import type { GraphQLSchema } from 'graphql';
import type { LocalApp, LocalExtension, LocalExtensionTarget } from './config.js';
import { type GraphQLDocumentFile } from './graphql.js';
import { type ExtensionTranslation } from './translations.js';
/** Where `sessions build` writes bundles, relative to the app root. */
export declare const BUILD_DIRECTORY = ".sessions/build";
export interface BuiltTarget {
    readonly target: string;
    /** Where the bundle was written. */
    readonly scriptPath: string;
    /** The bundled ES module for this target alone. */
    readonly script: string;
    /** The input query's text, or null for a target with no query. */
    readonly query: string | null;
}
export interface BuiltExtension {
    readonly extension: LocalExtension;
    readonly targets: readonly BuiltTarget[];
    readonly apiVersion: string;
    /** `translations/<locale>.json`, one entry per locale. */
    readonly translations: readonly ExtensionTranslation[];
}
/**
 * A target's bundle filename: its name with the dots kept —
 * `public.session.detail-list.row.js`.
 */
export declare function targetBundleName(target: string): string;
/**
 * Bundles one target's module on its own. Each target is its own script, so a
 * buyer-facing target never ships the code of a staff-only one, and each
 * loads only what it imports.
 */
export declare function buildTarget(app: LocalApp, extension: LocalExtension, target: LocalExtensionTarget, { minify, schema, }?: {
    minify?: boolean;
    schema?: GraphQLSchema;
}): Promise<BuiltTarget>;
/**
 * Whether `source` imports the React bindings, under any name the package
 * goes by ({@link PACKAGE_NAMES}): `@sessions/apps/react`, or the npm or JSR
 * name when it was installed without an alias.
 */
export declare function importsReactBindings(source: string): boolean;
/** Bundles every target of one extension. */
export declare function buildExtension(app: LocalApp, extension: LocalExtension, { minify, schema, }?: {
    minify?: boolean;
    schema?: GraphQLSchema;
}): Promise<BuiltExtension>;
/**
 * Generates types, then bundles every extension. Types come first so a
 * document that doesn't validate fails once, with its location, before any
 * bundling.
 */
export declare function buildApp(app: LocalApp, { minify, types }?: {
    minify?: boolean;
    types?: boolean;
}): Promise<BuiltExtension[]>;
/** Every `.graphql` file under `directory`, skipping dependencies and builds. */
export declare function findGraphQLDocuments(directory: string): Promise<string[]>;
export interface GeneratedTypes {
    readonly document: GraphQLDocumentFile;
    /** The `*.graphql.d.ts` path. */
    readonly output: string;
    /** False when the file already had exactly this content. */
    readonly written: boolean;
}
/**
 * `sessions types`: validates every `.graphql` document in every extension
 * (live queries and the mutations modules import) and writes the
 * `*.graphql.d.ts` beside each. Collects every invalid document before
 * failing, so one run lists them all.
 */
export declare function generateAppTypes(app: LocalApp, { schema }?: {
    schema?: GraphQLSchema;
}): Promise<GeneratedTypes[]>;
