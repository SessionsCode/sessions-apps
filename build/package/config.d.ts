import type { UIExtensionTarget } from './targets.js';
/**
 * `sessions.app.json`, at the root of an app project.
 *
 * @example
 * {
 *   "handle": "music",
 *   "name": "Music",
 *   "description": "A playlist for every session.",
 *   "icon": "./icon.png",
 *   "extensions": ["extensions/*"]
 * }
 */
export interface AppConfiguration {
    /** Lowercase letters, digits and hyphens; globally unique and permanent. */
    readonly handle: string;
    readonly name: string;
    readonly description?: string;
    /**
     * The app's icon, relative to the app root: a PNG, JPEG or WebP image up to
     * 5 MB, ideally square (at least 512×512). `sessions push` uploads it
     * whenever the file changes.
     */
    readonly icon?: string;
    /**
     * Directories holding one `sessions.extension.json` each. Globs are
     * relative to the app root; defaults to `extensions/*`.
     */
    readonly extensions?: readonly string[];
}
export interface ExtensionTargetConfiguration {
    readonly target: UIExtensionTarget;
    /**
     * The module whose default export renders this target, relative to the
     * extension directory. Give each target its own module: each is bundled on
     * its own, so a buyer-facing target never downloads staff-only code.
     */
    readonly module: string;
    /** A `.graphql` file holding the live query for this target. */
    readonly query?: string;
}
/**
 * `sessions.extension.json`, at the root of each extension directory.
 *
 * @example
 * {
 *   "handle": "playlist",
 *   "name": "Session playlist",
 *   "targets": [
 *     {"target": "business.session.details.block", "module": "./business.ts", "query": "./SessionQuery.graphql"},
 *     {"target": "public.session.detail-list.row", "module": "./public.ts", "query": "./SessionQuery.graphql"}
 *   ]
 * }
 */
export interface ExtensionConfiguration {
    /** Unique within the app. */
    readonly handle: string;
    readonly name: string;
    readonly description?: string;
    readonly targets: readonly ExtensionTargetConfiguration[];
}
export declare const APP_CONFIGURATION_FILE = "sessions.app.json";
export declare const EXTENSION_CONFIGURATION_FILE = "sessions.extension.json";
