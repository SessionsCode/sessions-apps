export interface LocalIcon {
    readonly path: string;
    readonly bytes: Uint8Array;
    readonly contentType: 'image/png' | 'image/jpeg' | 'image/webp';
    /** Hex SHA-256 of the bytes. */
    readonly hash: string;
    /** Null when the header couldn't be read. */
    readonly width: number | null;
    readonly height: number | null;
}
/** Reads an icon, checking its bytes really are the image type it claims. */
export declare function readIcon(file: string): Promise<LocalIcon>;
export declare function sniffImageType(bytes: Uint8Array): LocalIcon['contentType'] | null;
/** Width and height from the image header, without decoding it. */
export declare function imageDimensions(bytes: Uint8Array, contentType: LocalIcon['contentType']): {
    width: number;
    height: number;
} | null;
/** Per-project CLI state, kept beside the build output (never committed). */
export declare const STATE_FILE = ".sessions/state.json";
/**
 * Creates `.sessions/` with a `.gitignore` that ignores all of it — builds
 * and state are per machine — so an app repository needs no ignore rule.
 */
export declare function ensureSessionsDirectory(root: string): Promise<void>;
/**
 * Whether the icon needs uploading: the app has none, or this project last
 * uploaded different bytes to it (or never uploaded to it from here).
 */
export declare function iconChanged(root: string, { origin, appId, hash, remoteHasIcon, }: {
    origin: string;
    appId: string;
    hash: string;
    remoteHasIcon: boolean;
}): Promise<boolean>;
/** Records a successful upload, so the next push skips an unchanged icon. */
export declare function rememberIcon(root: string, { origin, appId, hash }: {
    origin: string;
    appId: string;
    hash: string;
}): Promise<void>;
