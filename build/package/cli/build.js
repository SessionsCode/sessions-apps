// @ts-self-types="./build.d.ts"
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { build as esbuild } from 'esbuild';
import { API_VERSION } from '../api.js';
import { GraphQLDocumentError, graphqlPlugin, loadExtensionSchema, readGraphQLDocument, writeDocumentTypes, } from './graphql.js';
import { readExtensionTranslations, } from './translations.js';
import { ensureSessionsDirectory } from './icon.js';
import { PACKAGE_NAMES } from './package-names.js';
import { PrintableError } from './ui.js';
/** Where `sessions build` writes bundles, relative to the app root. */
export const BUILD_DIRECTORY = '.sessions/build';
/**
 * A target's bundle filename: its name with the dots kept —
 * `public.session.detail-list.row.js`.
 */
export function targetBundleName(target) {
    return `${target}.js`;
}
/**
 * Bundles one target's module on its own. Each target is its own script, so a
 * buyer-facing target never ships the code of a staff-only one, and each
 * loads only what it imports.
 */
export async function buildTarget(app, extension, target, { minify = true, schema = loadExtensionSchema(), } = {}) {
    const outputDirectory = path.join(app.root, BUILD_DIRECTORY, extension.configuration.handle);
    await ensureSessionsDirectory(app.root);
    await mkdir(outputDirectory, { recursive: true });
    const scriptPath = path.join(outputDirectory, targetBundleName(target.target));
    try {
        await esbuild({
            entryPoints: [target.modulePath],
            bundle: true,
            format: 'esm',
            platform: 'browser',
            target: 'es2022',
            minify,
            sourcemap: false,
            outfile: scriptPath,
            logLevel: 'silent',
            jsx: 'automatic',
            // `@sessions/apps/preact` and `/react` extensions use the automatic JSX
            // runtime of whichever framework the module imports from.
            jsxImportSource: (await usesReact(target.modulePath))
                ? 'react'
                : 'preact',
            define: { 'process.env.NODE_ENV': '"production"' },
            // `import savePlaylist from './SavePlaylistMutation.graphql'`: validated
            // against the extension API, and refused in a read-only target.
            plugins: [graphqlPlugin({ schema, target: target.target })],
        });
    }
    catch (error) {
        throw new PrintableError(`Could not bundle ${extension.configuration.handle} → ${target.target}:\n${formatBuildFailure(error)}`);
    }
    let query = null;
    if (target.queryPath != null) {
        const { document, text } = await readGraphQLDocument(schema, target.queryPath);
        if (document.kind !== 'query') {
            throw new GraphQLDocumentError([
                {
                    file: target.queryPath,
                    message: `The live query of ${target.target} must be a \`query\`, not a \`${document.kind}\`. Run mutations with \`api.mutate\`.`,
                },
            ]);
        }
        query = text.trim();
    }
    return {
        target: target.target,
        scriptPath,
        script: await readFile(scriptPath, 'utf8'),
        query,
    };
}
/** esbuild's errors as `file:line:column: message`, one per line. */
function formatBuildFailure(error) {
    const { errors } = error;
    if (!Array.isArray(errors) || errors.length === 0) {
        return error.message;
    }
    return errors
        .map(({ text, location }) => {
        if (location == null)
            return text;
        const file = path.relative(process.cwd(), location.file) || location.file;
        return `${file}:${location.line}:${location.column + 1}: ${text}`;
    })
        .join('\n');
}
/** Whether a module imports `@sessions/apps/react` (so JSX means React). */
async function usesReact(modulePath) {
    try {
        return importsReactBindings(await readFile(modulePath, 'utf8'));
    }
    catch {
        return false;
    }
}
/**
 * Whether `source` imports the React bindings, under any name the package
 * goes by ({@link PACKAGE_NAMES}): `@sessions/apps/react`, or the npm or JSR
 * name when it was installed without an alias.
 */
export function importsReactBindings(source) {
    return [...PACKAGE_NAMES].some((name) => new RegExp(`from\\s+['"]${name.replace(/[.]/g, '\\.')}/react['"]`).test(source));
}
/** Bundles every target of one extension. */
export async function buildExtension(app, extension, { minify, schema = loadExtensionSchema(), } = {}) {
    const targets = [];
    for (const target of extension.targets) {
        targets.push(await buildTarget(app, extension, target, { minify, schema }));
    }
    const translations = await readExtensionTranslations(extension.root);
    await writeFile(path.join(app.root, BUILD_DIRECTORY, extension.configuration.handle, 'targets.json'), JSON.stringify(targets.map(({ target, scriptPath, query }) => ({
        target,
        script: path.basename(scriptPath),
        query,
    })), null, 2) + '\n');
    return { extension, targets, apiVersion: API_VERSION, translations };
}
/**
 * Generates types, then bundles every extension. Types come first so a
 * document that doesn't validate fails once, with its location, before any
 * bundling.
 */
export async function buildApp(app, { minify, types = true } = {}) {
    const schema = loadExtensionSchema();
    if (types)
        await generateAppTypes(app, { schema });
    const built = [];
    for (const extension of app.extensions) {
        built.push(await buildExtension(app, extension, { minify, schema }));
    }
    return built;
}
const SKIPPED_DIRECTORIES = new Set(['node_modules', '.sessions', '.git']);
/** Every `.graphql` file under `directory`, skipping dependencies and builds. */
export async function findGraphQLDocuments(directory) {
    const found = [];
    const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            if (!SKIPPED_DIRECTORIES.has(entry.name)) {
                found.push(...(await findGraphQLDocuments(full)));
            }
        }
        else if (entry.isFile() && entry.name.endsWith('.graphql')) {
            found.push(full);
        }
    }
    return found;
}
/**
 * `sessions types`: validates every `.graphql` document in every extension
 * (live queries and the mutations modules import) and writes the
 * `*.graphql.d.ts` beside each. Collects every invalid document before
 * failing, so one run lists them all.
 */
export async function generateAppTypes(app, { schema = loadExtensionSchema() } = {}) {
    const files = new Set();
    for (const extension of app.extensions) {
        for (const file of await findGraphQLDocuments(extension.root)) {
            files.add(file);
        }
        // A live query may live outside the extension directory.
        for (const target of extension.targets) {
            if (target.queryPath != null)
                files.add(target.queryPath);
        }
    }
    const generated = [];
    const failures = [];
    for (const file of files) {
        try {
            const { document } = await readGraphQLDocument(schema, file);
            const written = await writeDocumentTypes(schema, document);
            generated.push({ document, output: `${file}.d.ts`, written });
        }
        catch (error) {
            if (error instanceof GraphQLDocumentError)
                failures.push(error);
            else
                throw error;
        }
    }
    if (failures.length > 0) {
        throw new GraphQLDocumentError(failures.flatMap((failure) => failure.diagnostics));
    }
    return generated;
}
