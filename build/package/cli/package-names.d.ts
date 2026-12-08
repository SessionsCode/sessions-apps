/**
 * The names this package goes by in a `package.json`: `@sessions/apps` (its
 * import name, and its name on JSR), `@sessions.code/apps` (its name on npm),
 * and `@jsr/sessions__apps` (what JSR's npm compatibility layer calls it).
 * The CLI finds its own manifest and schema by these.
 */
export declare const PACKAGE_NAMES: ReadonlySet<string>;
/** The package's name on npm, in the `@sessions.code` scope. */
export declare const NPM_NAME = "@sessions.code/apps";
/** The package's name on JSR, and its import name everywhere. */
export declare const JSR_NAME = "@sessions/apps";
