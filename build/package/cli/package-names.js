// @ts-self-types="./package-names.d.ts"
/**
 * The names this package goes by in a `package.json`: `@sessions/apps` (its
 * import name, and its name on JSR), `@sessions.code/apps` (its name on npm),
 * and `@jsr/sessions__apps` (what JSR's npm compatibility layer calls it).
 * The CLI finds its own manifest and schema by these.
 */
export const PACKAGE_NAMES = new Set([
    '@sessions/apps',
    '@sessions.code/apps',
    '@jsr/sessions__apps',
]);
/** The package's name on npm, in the `@sessions.code` scope. */
export const NPM_NAME = '@sessions.code/apps';
/** The package's name on JSR, and its import name everywhere. */
export const JSR_NAME = '@sessions/apps';
