// @ts-self-types="./config.d.ts"
import { readFile, readdir, stat } from 'node:fs/promises';
import * as path from 'node:path';
// Leaf entry points only: the package's index registers the `sessions-*` custom
// elements, which needs a DOM the CLI doesn't have.
import { isUIExtensionTarget } from '../targets.js';
import { APP_CONFIGURATION_FILE, EXTENSION_CONFIGURATION_FILE, } from '../config.js';
import { PrintableError } from './ui.js';
const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
const ICON_EXTENSIONS = /\.(?:png|jpe?g|webp)$/i;
/** The upload endpoint's limit for an image. */
export const MAX_ICON_BYTES = 5 * 1024 * 1024;
/**
 * The limits Sessions enforces on push. An extension's name and description
 * head its card in one line each, and an app's description sits in two
 * lines of a list row, so these keep them from wrapping.
 */
const MAX_NAME_LENGTH = 40;
const MAX_APP_DESCRIPTION_LENGTH = 140;
const MAX_EXTENSION_DESCRIPTION_LENGTH = 80;
function checkLength(file, field, value, max) {
    if (typeof value === 'string' && value.trim().length > max) {
        throw new PrintableError(`${file}: "${field}" is ${value.trim().length} characters; keep it to ${max} so it fits where Sessions shows it.`);
    }
}
async function readJson(file) {
    let source;
    try {
        source = await readFile(file, 'utf8');
    }
    catch (error) {
        if (error.code === 'ENOENT') {
            throw new PrintableError(`Could not find ${path.relative(process.cwd(), file) || file}.`);
        }
        throw error;
    }
    try {
        return JSON.parse(source);
    }
    catch (error) {
        throw new PrintableError(`${path.relative(process.cwd(), file)} is not valid JSON: ${error.message}`);
    }
}
function isRecord(value) {
    return typeof value === 'object' && value != null && !Array.isArray(value);
}
/** Validates the shape of `sessions.app.json`. */
export function parseAppConfiguration(raw, file = APP_CONFIGURATION_FILE) {
    if (!isRecord(raw))
        throw new PrintableError(`${file} must be a JSON object.`);
    const { handle, name, description, icon, extensions } = raw;
    if (typeof handle !== 'string' || !HANDLE_PATTERN.test(handle)) {
        throw new PrintableError(`${file}: "handle" must be lowercase letters, digits and hyphens (up to 64 characters).`);
    }
    if (typeof name !== 'string' || name.trim().length === 0) {
        throw new PrintableError(`${file}: "name" is required.`);
    }
    if (description != null && typeof description !== 'string') {
        throw new PrintableError(`${file}: "description" must be a string.`);
    }
    checkLength(file, 'name', name, MAX_NAME_LENGTH);
    checkLength(file, 'description', description, MAX_APP_DESCRIPTION_LENGTH);
    if (icon != null &&
        (typeof icon !== 'string' || !ICON_EXTENSIONS.test(icon))) {
        throw new PrintableError(`${file}: "icon" must be the path of a .png, .jpg, .jpeg or .webp image, like "./icon.png".`);
    }
    if (extensions != null &&
        (!Array.isArray(extensions) ||
            extensions.some((entry) => typeof entry !== 'string'))) {
        throw new PrintableError(`${file}: "extensions" must be a list of directory globs.`);
    }
    return {
        handle,
        name: name.trim(),
        description: description?.trim() || undefined,
        icon: icon ?? undefined,
        extensions: extensions ?? ['extensions/*'],
    };
}
/** Validates the shape of `sessions.extension.json`. */
export function parseExtensionConfiguration(raw, file = EXTENSION_CONFIGURATION_FILE) {
    if (!isRecord(raw))
        throw new PrintableError(`${file} must be a JSON object.`);
    const { handle, name, description, targets } = raw;
    if (typeof handle !== 'string' || !HANDLE_PATTERN.test(handle)) {
        throw new PrintableError(`${file}: "handle" must be lowercase letters, digits and hyphens (up to 64 characters).`);
    }
    if (typeof name !== 'string' || name.trim().length === 0) {
        throw new PrintableError(`${file}: "name" is required.`);
    }
    if (description != null && typeof description !== 'string') {
        throw new PrintableError(`${file}: "description" must be a string.`);
    }
    checkLength(file, 'name', name, MAX_NAME_LENGTH);
    checkLength(file, 'description', description, MAX_EXTENSION_DESCRIPTION_LENGTH);
    if (!Array.isArray(targets) || targets.length === 0) {
        throw new PrintableError(`${file}: declare at least one entry in "targets".`);
    }
    const seen = new Set();
    const parsedTargets = targets.map((entry, index) => {
        const label = `${file}: targets[${index}]`;
        if (!isRecord(entry))
            throw new PrintableError(`${label} must be an object.`);
        const { target, module, query } = entry;
        if (typeof target !== 'string' || !isUIExtensionTarget(target)) {
            throw new PrintableError(`${label}: unknown target "${String(target)}". See https://go.sessions.website/build/apps/targets.`);
        }
        if (seen.has(target)) {
            throw new PrintableError(`${label}: target "${target}" is declared twice.`);
        }
        seen.add(target);
        if (typeof module !== 'string' || module.length === 0) {
            throw new PrintableError(`${label}: "module" is required.`);
        }
        if (query != null && typeof query !== 'string') {
            throw new PrintableError(`${label}: "query" must be a file path.`);
        }
        return { target, module, query: query ?? undefined };
    });
    return {
        handle,
        name: name.trim(),
        description: description?.trim() || undefined,
        targets: parsedTargets,
    };
}
/** Expands the `extensions` directory globs (`extensions/*`, or exact paths). */
async function resolveExtensionDirectories(root, patterns) {
    const directories = new Set();
    for (const pattern of patterns) {
        if (pattern.endsWith('/*')) {
            const parent = path.resolve(root, pattern.slice(0, -2));
            let entries;
            try {
                entries = await readdir(parent);
            }
            catch {
                continue;
            }
            for (const entry of entries.sort()) {
                const candidate = path.join(parent, entry);
                if ((await stat(candidate)).isDirectory())
                    directories.add(candidate);
            }
        }
        else {
            directories.add(path.resolve(root, pattern));
        }
    }
    return [...directories];
}
export async function loadLocalExtension(root) {
    const configurationPath = path.join(root, EXTENSION_CONFIGURATION_FILE);
    const configuration = parseExtensionConfiguration(await readJson(configurationPath), path.relative(process.cwd(), configurationPath));
    return {
        root,
        configurationPath,
        configuration,
        targets: configuration.targets.map((target) => ({
            ...target,
            modulePath: path.resolve(root, target.module),
            queryPath: target.query ? path.resolve(root, target.query) : null,
        })),
    };
}
/**
 * Loads `sessions.app.json` from `root` and every extension it points at.
 * A directory under an `extensions` glob without a `sessions.extension.json`
 * is skipped, so a `README` or a shared folder can sit beside them.
 */
export async function loadLocalApp(root = process.cwd()) {
    const configurationPath = path.join(root, APP_CONFIGURATION_FILE);
    const configuration = parseAppConfiguration(await readJson(configurationPath));
    let iconPath = null;
    if (configuration.icon != null) {
        iconPath = path.resolve(root, configuration.icon);
        let size;
        try {
            size = (await stat(iconPath)).size;
        }
        catch {
            throw new PrintableError(`${APP_CONFIGURATION_FILE}: the icon ${configuration.icon} does not exist.`);
        }
        if (size > MAX_ICON_BYTES) {
            throw new PrintableError(`${APP_CONFIGURATION_FILE}: the icon ${configuration.icon} is ${(size / 1024 / 1024).toFixed(1)} MB; the limit is 5 MB.`);
        }
    }
    const directories = await resolveExtensionDirectories(root, configuration.extensions ?? ['extensions/*']);
    const extensions = [];
    const handles = new Set();
    for (const directory of directories) {
        try {
            await stat(path.join(directory, EXTENSION_CONFIGURATION_FILE));
        }
        catch {
            continue;
        }
        const extension = await loadLocalExtension(directory);
        if (handles.has(extension.configuration.handle)) {
            throw new PrintableError(`Two extensions share the handle "${extension.configuration.handle}".`);
        }
        handles.add(extension.configuration.handle);
        extensions.push(extension);
    }
    return { root, configurationPath, configuration, iconPath, extensions };
}
