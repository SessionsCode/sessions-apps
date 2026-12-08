// @ts-self-types="./icon.d.ts"
/**
 * The app icon `sessions.app.json` names: read, sized, and uploaded on push —
 * only when its bytes changed since the last upload this project made to
 * that app, remembered in `.sessions/state.json`.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { PrintableError } from './ui.js';
/** Reads an icon, checking its bytes really are the image type it claims. */
export async function readIcon(file) {
    const bytes = new Uint8Array(await readFile(file));
    const contentType = sniffImageType(bytes);
    if (contentType == null) {
        throw new PrintableError(`${path.relative(process.cwd(), file) || file} is not a PNG, JPEG or WebP image.`);
    }
    const dimensions = imageDimensions(bytes, contentType);
    return {
        path: file,
        bytes,
        contentType,
        hash: createHash('sha256').update(bytes).digest('hex'),
        width: dimensions?.width ?? null,
        height: dimensions?.height ?? null,
    };
}
export function sniffImageType(bytes) {
    if (bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47) {
        return 'image/png';
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return 'image/jpeg';
    }
    if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') {
        return 'image/webp';
    }
    return null;
}
function ascii(bytes, start, end) {
    return String.fromCharCode(...bytes.subarray(start, end));
}
/** Width and height from the image header, without decoding it. */
export function imageDimensions(bytes, contentType) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    try {
        switch (contentType) {
            case 'image/png':
                // The IHDR chunk always comes first.
                return { width: view.getUint32(16), height: view.getUint32(20) };
            case 'image/jpeg': {
                let offset = 2;
                while (offset + 9 < bytes.length) {
                    if (bytes[offset] !== 0xff)
                        return null;
                    const marker = bytes[offset + 1];
                    const length = view.getUint16(offset + 2);
                    // SOF0–SOF15, minus DHT (C4), JPG (C8) and DAC (CC).
                    if (marker >= 0xc0 &&
                        marker <= 0xcf &&
                        marker !== 0xc4 &&
                        marker !== 0xc8 &&
                        marker !== 0xcc) {
                        return {
                            height: view.getUint16(offset + 5),
                            width: view.getUint16(offset + 7),
                        };
                    }
                    offset += 2 + length;
                }
                return null;
            }
            case 'image/webp': {
                const chunk = ascii(bytes, 12, 16);
                if (chunk === 'VP8X') {
                    const width = 1 + (view.getUint32(24, true) & 0xffffff);
                    const height = 1 + (view.getUint32(27, true) & 0xffffff);
                    return { width, height };
                }
                if (chunk === 'VP8 ') {
                    return {
                        width: view.getUint16(26, true) & 0x3fff,
                        height: view.getUint16(28, true) & 0x3fff,
                    };
                }
                if (chunk === 'VP8L') {
                    const bits = view.getUint32(21, true);
                    return {
                        width: (bits & 0x3fff) + 1,
                        height: ((bits >> 14) & 0x3fff) + 1,
                    };
                }
                return null;
            }
        }
    }
    catch {
        return null;
    }
}
/** Per-project CLI state, kept beside the build output (never committed). */
export const STATE_FILE = '.sessions/state.json';
async function readState(root) {
    try {
        return JSON.parse(await readFile(path.join(root, STATE_FILE), 'utf8'));
    }
    catch {
        return {};
    }
}
/**
 * Creates `.sessions/` with a `.gitignore` that ignores all of it — builds
 * and state are per machine — so an app repository needs no ignore rule.
 */
export async function ensureSessionsDirectory(root) {
    const directory = path.join(root, '.sessions');
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, '.gitignore'), '*\n', {
        flag: 'wx',
    }).catch(() => { });
}
async function writeState(root, state) {
    const file = path.join(root, STATE_FILE);
    await ensureSessionsDirectory(root);
    await writeFile(file, JSON.stringify(state, null, 2) + '\n');
}
function iconKey(origin, appId) {
    return `${origin} ${appId}`;
}
/**
 * Whether the icon needs uploading: the app has none, or this project last
 * uploaded different bytes to it (or never uploaded to it from here).
 */
export async function iconChanged(root, { origin, appId, hash, remoteHasIcon, }) {
    if (!remoteHasIcon)
        return true;
    const state = await readState(root);
    return state.icons?.[iconKey(origin, appId)] !== hash;
}
/** Records a successful upload, so the next push skips an unchanged icon. */
export async function rememberIcon(root, { origin, appId, hash }) {
    const state = await readState(root);
    await writeState(root, {
        ...state,
        icons: { ...state.icons, [iconKey(origin, appId)]: hash },
    });
}
