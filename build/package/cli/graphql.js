// @ts-self-types="./graphql.d.ts"
/**
 * GraphQL documents in an app: the live query a target declares in
 * `sessions.extension.json`, and the `.graphql` files a module imports and
 * passes to `api.mutate`. Everything here validates against the extension API
 * schema (shipped in the package as `schema/extensions.graphql`) and generates
 * the `*.graphql.d.ts` files that type each document's default export.
 *
 * The generator is deliberately small — the extension API is a few dozen
 * types — and prints types the SDK owns (`GraphQLDocument` from
 * `@sessions/apps`), so an app never depends on Sessions' internal GraphQL
 * tooling.
 */
import { existsSync, readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GraphQLError, Kind, Source, buildSchema, isAbstractType, isCompositeType, isEnumType, isInputObjectType, isListType, isNonNullType, isObjectType, isScalarType, parse, stripIgnoredCharacters, typeFromAST, validate, } from 'graphql';
import { targetSurface } from '../targets.js';
import { PACKAGE_NAMES } from './package-names.js';
import { PrintableError } from './ui.js';
// ---------------------------------------------------------------------------
// The schema
// ---------------------------------------------------------------------------
/** Where the packed package keeps the extension API schema. */
export const PACKAGED_SCHEMA_PATH = 'schema/extensions.graphql';
function packageLocation() {
    let directory = path.dirname(fileURLToPath(import.meta.url));
    for (;;) {
        const manifest = path.join(directory, 'package.json');
        if (existsSync(manifest)) {
            try {
                const { name, workspaceExtensionSchema } = JSON.parse(readFileSync(manifest, 'utf8'));
                if (PACKAGE_NAMES.has(name ?? '')) {
                    return {
                        root: directory,
                        workspaceSchema: typeof workspaceExtensionSchema === 'string'
                            ? workspaceExtensionSchema
                            : null,
                    };
                }
            }
            catch {
                // Keep walking.
            }
        }
        const parent = path.dirname(directory);
        if (parent === directory) {
            throw new PrintableError('Could not find the @sessions/apps package directory.');
        }
        directory = parent;
    }
}
/**
 * The extension API schema's SDL file: the copy packed into `schema/` for an
 * installed package, or, while the package runs from the source tree it is
 * developed in, the schema's source itself, so the CLI never validates
 * against a stale copy.
 */
export function extensionSchemaPath() {
    const { root, workspaceSchema } = packageLocation();
    const candidates = [
        ...(workspaceSchema == null ? [] : [path.resolve(root, workspaceSchema)]),
        path.join(root, PACKAGED_SCHEMA_PATH),
    ];
    const found = candidates.find((candidate) => existsSync(candidate));
    if (found == null) {
        throw new PrintableError(`The extension API schema is missing from @sessions/apps (looked in ${candidates.join(', ')}). Reinstall the package.`);
    }
    return found;
}
let cachedSchema;
/** Parses (once per path) the extension API schema. */
export function loadExtensionSchema(schemaPath = extensionSchemaPath()) {
    if (cachedSchema?.path === schemaPath)
        return cachedSchema.schema;
    const schema = buildSchema(readFileSync(schemaPath, 'utf8'));
    cachedSchema = { path: schemaPath, schema };
    return schema;
}
/** One or more problems with `.graphql` documents, each with its location. */
export class GraphQLDocumentError extends PrintableError {
    diagnostics;
    constructor(diagnostics) {
        super(diagnostics.map(formatDiagnostic).join('\n'));
        this.diagnostics = diagnostics;
    }
}
function formatDiagnostic({ file, line, column, message }) {
    const where = path.relative(process.cwd(), file) || file;
    return line == null
        ? `${where}: ${message}`
        : `${where}:${line}:${column ?? 1}: ${message}`;
}
function diagnosticsFromError(file, text, error) {
    const lines = text.split('\n');
    const locations = error.locations?.length ? error.locations : [undefined];
    return locations.map((location) => ({
        file,
        line: location?.line,
        column: location?.column,
        lineText: location ? lines[location.line - 1] : undefined,
        message: error.message,
    }));
}
function diagnosticAt(file, text, node, message) {
    if (node?.loc == null)
        return { file, message };
    const before = text.slice(0, node.loc.start).split('\n');
    const line = before.length;
    return {
        file,
        line,
        column: before[before.length - 1].length + 1,
        lineText: text.split('\n')[line - 1],
        message,
    };
}
/**
 * Parses and validates one `.graphql` document against the extension API:
 * exactly one named operation (plus any fragments it uses), valid for the
 * schema. Throws a {@link GraphQLDocumentError} with file:line:column for each
 * problem.
 */
export function parseGraphQLDocument(schema, file, text) {
    let document;
    try {
        document = parse(new Source(text, file));
    }
    catch (error) {
        if (error instanceof GraphQLError) {
            throw new GraphQLDocumentError(diagnosticsFromError(file, text, error));
        }
        throw error;
    }
    const operations = document.definitions.filter((definition) => definition.kind === Kind.OPERATION_DEFINITION);
    if (operations.length !== 1) {
        throw new GraphQLDocumentError([
            diagnosticAt(file, text, operations[1], operations.length === 0
                ? 'A document needs exactly one operation (a `query` or `mutation`); this one has none.'
                : `A document holds exactly one operation; this one has ${operations.length}. Put each in its own .graphql file.`),
        ]);
    }
    const operation = operations[0];
    if (operation.name == null) {
        throw new GraphQLDocumentError([
            diagnosticAt(file, text, operation, `Name the operation (\`${operation.operation} ${suggestName(file)} { … }\`): the name types the generated \`…Data\` and \`…Variables\`.`),
        ]);
    }
    const errors = validate(schema, document);
    if (errors.length > 0) {
        throw new GraphQLDocumentError(errors.flatMap((error) => diagnosticsFromError(file, text, error)));
    }
    return {
        file,
        document,
        operation,
        name: operation.name.value,
        kind: operation.operation,
        source: stripIgnoredCharacters(text),
    };
}
function suggestName(file) {
    return path
        .basename(file, '.graphql')
        .replace(/(Query|Mutation)$/, '')
        .replace(/[^A-Za-z0-9_]/g, '');
}
/** Reads, parses and validates a `.graphql` file. */
export async function readGraphQLDocument(schema, file) {
    let text;
    try {
        text = await readFile(file, 'utf8');
    }
    catch {
        throw new PrintableError(`Could not read ${path.relative(process.cwd(), file) || file}.`);
    }
    return { document: parseGraphQLDocument(schema, file, text), text };
}
/**
 * Checks that a document is an operation `target` may run: a buyer-facing
 * (`public.*`) target is read-only, so a mutation imported by its module —
 * which would ship to buyers and fail at runtime — is a build error, and no
 * target runs subscriptions.
 */
export function assertOperationAllowed(document, text, target) {
    if (document.kind === 'subscription') {
        throw new GraphQLDocumentError([
            diagnosticAt(document.file, text, document.operation, 'The extension API has no subscriptions: the live query already re-runs as its data changes.'),
        ]);
    }
    if (document.kind === 'mutation' && targetSurface(target) !== 'business') {
        throw new GraphQLDocumentError([
            diagnosticAt(document.file, text, document.operation, `\`mutation ${document.name}\` is imported by the module of ${target}, which is read-only (its viewer may be an anonymous buyer, and it has no \`api.mutate\`). Import mutations only from a business.* target's module.`),
        ]);
    }
}
// ---------------------------------------------------------------------------
// The esbuild plugin
// ---------------------------------------------------------------------------
/**
 * Lets a module `import savePlaylist from './SavePlaylistMutation.graphql'`:
 * each document is validated against the extension API schema at build time
 * and becomes `{source, name}` — what `api.mutate` takes. A mutation imported
 * (directly or not) by a read-only target's module fails the build.
 */
export function graphqlPlugin({ schema, target, }) {
    return {
        name: 'sessions-graphql',
        setup(build) {
            build.onLoad({ filter: /\.graphql$/ }, async ({ path: file }) => {
                const text = await readFile(file, 'utf8');
                try {
                    const document = parseGraphQLDocument(schema, file, text);
                    assertOperationAllowed(document, text, target);
                    return {
                        loader: 'js',
                        contents: `export default ${JSON.stringify({
                            source: document.source,
                            name: document.name,
                        })};`,
                        watchFiles: [file],
                    };
                }
                catch (error) {
                    if (!(error instanceof GraphQLDocumentError))
                        throw error;
                    return {
                        errors: error.diagnostics.map((diagnostic) => ({
                            text: diagnostic.message,
                            location: diagnostic.line == null
                                ? { file }
                                : {
                                    file,
                                    line: diagnostic.line,
                                    column: (diagnostic.column ?? 1) - 1,
                                    lineText: diagnostic.lineText,
                                },
                        })),
                    };
                }
            });
        },
    };
}
// ---------------------------------------------------------------------------
// Type generation
// ---------------------------------------------------------------------------
/** `SavePlaylist` (a mutation) → `SavePlaylistMutation`. */
export function operationTypeName(document) {
    const suffix = document.kind === 'query' ? 'Query' : 'Mutation';
    return document.name.endsWith(suffix)
        ? document.name
        : `${document.name}${suffix}`;
}
/** The `*.graphql.d.ts` path beside a document. */
export function typesPathFor(file) {
    return `${file}.d.ts`;
}
const SCALAR_TYPES = {
    ID: 'string',
    String: 'string',
    Int: 'number',
    Float: 'number',
    Boolean: 'boolean',
    JSON: 'unknown',
};
function scalarType(name) {
    // Custom scalars in the extension API (`DateTime`, `URL`,
    // `UIExtensionTarget`) all travel as strings.
    return SCALAR_TYPES[name] ?? 'string';
}
/** `readonly T[]`, parenthesizing a union element. */
function listOf(element) {
    return element.includes('|')
        ? `readonly (${element})[]`
        : `readonly ${element}[]`;
}
function indent(level) {
    return '  '.repeat(level);
}
function stringLiteral(value) {
    return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}
class TypePrinter {
    #schema;
    #fragments;
    constructor(schema, document) {
        this.#schema = schema;
        this.#fragments = new Map(document.definitions
            .filter((definition) => definition.kind === Kind.FRAGMENT_DEFINITION)
            .map((fragment) => [fragment.name.value, fragment]));
    }
    /** The object type (or union of them) a selection set produces. */
    selection(parent, selectionSets, level) {
        if (isAbstractType(parent) && this.#hasTypeConditions(selectionSets)) {
            const members = this.#schema
                .getPossibleTypes(parent)
                .map((type) => this.#fields(parent, type, selectionSets, level, true));
            return members.join(' | ');
        }
        return this.#fields(parent, isObjectType(parent) ? parent : undefined, selectionSets, level, false);
    }
    #hasTypeConditions(selectionSets) {
        return selectionSets.some((set) => set.selections.some((selection) => {
            if (selection.kind === Kind.INLINE_FRAGMENT) {
                return (selection.typeCondition != null ||
                    this.#hasTypeConditions([selection.selectionSet]));
            }
            if (selection.kind === Kind.FRAGMENT_SPREAD)
                return true;
            return false;
        }));
    }
    /** Whether a fragment on `condition` applies to `parent` / `concrete`. */
    #applies(condition, parent, concrete) {
        if (condition == null || condition === parent.name)
            return true;
        if (concrete == null)
            return false;
        if (condition === concrete.name)
            return true;
        const type = this.#schema.getType(condition);
        return (type != null &&
            isAbstractType(type) &&
            this.#schema.isSubType(type, concrete));
    }
    #collect(parent, concrete, selectionSets, fields) {
        for (const set of selectionSets) {
            for (const selection of set.selections) {
                switch (selection.kind) {
                    case Kind.FIELD: {
                        const key = selection.alias?.value ?? selection.name.value;
                        const optional = (selection.directives ?? []).some((directive) => directive.name.value === 'include' ||
                            directive.name.value === 'skip');
                        const existing = fields.get(key);
                        if (existing) {
                            existing.nodes.push(selection);
                            existing.optional &&= optional;
                        }
                        else {
                            fields.set(key, {
                                name: selection.name.value,
                                nodes: [selection],
                                optional,
                            });
                        }
                        break;
                    }
                    case Kind.INLINE_FRAGMENT: {
                        if (this.#applies(selection.typeCondition?.name.value, parent, concrete)) {
                            this.#collect(parent, concrete, [selection.selectionSet], fields);
                        }
                        break;
                    }
                    case Kind.FRAGMENT_SPREAD: {
                        const fragment = this.#fragments.get(selection.name.value);
                        if (fragment != null &&
                            this.#applies(fragment.typeCondition.name.value, parent, concrete)) {
                            this.#collect(parent, concrete, [fragment.selectionSet], fields);
                        }
                        break;
                    }
                }
            }
        }
    }
    #fields(parent, concrete, selectionSets, level, discriminate) {
        const fields = new Map();
        this.#collect(parent, concrete, selectionSets, fields);
        const owner = concrete ?? parent;
        const lines = [];
        if (discriminate && concrete != null && !fields.has('__typename')) {
            lines.push(`${indent(level + 1)}readonly __typename: ${stringLiteral(concrete.name)};`);
        }
        for (const [key, { name, nodes, optional }] of fields) {
            let type;
            if (name === '__typename') {
                type = concrete
                    ? stringLiteral(concrete.name)
                    : isAbstractType(parent)
                        ? this.#schema
                            .getPossibleTypes(parent)
                            .map((possible) => stringLiteral(possible.name))
                            .join(' | ')
                        : stringLiteral(parent.name);
            }
            else {
                const definition = 'getFields' in owner ? owner.getFields()[name] : undefined;
                if (definition == null)
                    continue;
                type = this.#output(definition.type, nodes
                    .map((node) => node.selectionSet)
                    .filter((set) => set != null), level + 1);
            }
            lines.push(`${indent(level + 1)}readonly ${key}${optional ? '?' : ''}: ${type};`);
        }
        if (lines.length === 0)
            return '{}';
        return `{\n${lines.join('\n')}\n${indent(level)}}`;
    }
    #output(type, selectionSets, level) {
        if (isNonNullType(type)) {
            return this.#nonNullOutput(type.ofType, selectionSets, level);
        }
        return `${this.#nonNullOutput(type, selectionSets, level)} | null`;
    }
    #nonNullOutput(type, selectionSets, level) {
        if (isNonNullType(type)) {
            return this.#nonNullOutput(type.ofType, selectionSets, level);
        }
        if (isListType(type)) {
            return listOf(this.#output(type.ofType, selectionSets, level));
        }
        if (isScalarType(type))
            return scalarType(type.name);
        if (isEnumType(type)) {
            return type
                .getValues()
                .map((value) => stringLiteral(value.name))
                .join(' | ');
        }
        if (isCompositeType(type)) {
            return this.selection(type, selectionSets, level);
        }
        return 'unknown';
    }
    input(type, level, seen) {
        if (isNonNullType(type))
            return this.#nonNullInput(type.ofType, level, seen);
        return `${this.#nonNullInput(type, level, seen)} | null`;
    }
    #nonNullInput(type, level, seen) {
        if (isNonNullType(type))
            return this.#nonNullInput(type.ofType, level, seen);
        if (isListType(type)) {
            return listOf(this.input(type.ofType, level, seen));
        }
        if (isScalarType(type))
            return scalarType(type.name);
        if (isEnumType(type)) {
            return type
                .getValues()
                .map((value) => stringLiteral(value.name))
                .join(' | ');
        }
        if (isInputObjectType(type)) {
            // A self-referencing input type would print forever.
            if (seen.has(type.name))
                return 'Record<string, unknown>';
            const nested = new Set(seen).add(type.name);
            const lines = Object.values(type.getFields()).map((field) => {
                const optional = !isNonNullType(field.type) || field.defaultValue !== undefined;
                return `${indent(level + 1)}readonly ${field.name}${optional ? '?' : ''}: ${this.input(field.type, level + 1, nested)};`;
            });
            return lines.length === 0
                ? '{}'
                : `{\n${lines.join('\n')}\n${indent(level)}}`;
        }
        return 'unknown';
    }
}
/**
 * The `*.graphql.d.ts` for one document: `<Name>Data`, `<Name>Variables`, and
 * a default export typed as a `GraphQLDocument` carrying both — so
 * `api.mutate(savePlaylist, {variables})` checks the variables and types
 * `result.data`, and `useQuery<SessionPlaylistQueryData>()` needs no
 * hand-written interface.
 */
export function generateDocumentTypes(schema, document) {
    const printer = new TypePrinter(schema, document.document);
    const baseName = operationTypeName(document);
    const root = document.kind === 'mutation'
        ? schema.getMutationType()
        : document.kind === 'subscription'
            ? schema.getSubscriptionType()
            : schema.getQueryType();
    if (root == null) {
        throw new PrintableError(`The extension API has no ${document.kind} type (${document.file}).`);
    }
    const data = printer.selection(root, [document.operation.selectionSet], 0);
    const variableLines = (document.operation.variableDefinitions ?? []).map((definition) => {
        const type = typeFromAST(schema, definition.type);
        const optional = definition.type.kind !== Kind.NON_NULL_TYPE ||
            definition.defaultValue != null;
        return `  readonly ${definition.variable.name.value}${optional ? '?' : ''}: ${type ? printer.input(type, 1, new Set()) : 'unknown'};`;
    });
    return [
        `// Generated by \`sessions types\` from ${path.basename(document.file)}. Do not edit.`,
        `import type {GraphQLDocument} from '@sessions/apps';`,
        '',
        `export type ${baseName}Data = ${data};`,
        '',
        variableLines.length === 0
            ? `export type ${baseName}Variables = Record<string, never>;`
            : `export interface ${baseName}Variables {\n${variableLines.join('\n')}\n}`,
        '',
        `declare const document: GraphQLDocument<${baseName}Data, ${baseName}Variables>;`,
        'export default document;',
        '',
    ].join('\n');
}
/**
 * Writes the `*.graphql.d.ts` beside `file`, unless it already says exactly
 * that (so a watcher or `tsc --build` doesn't see a change). Returns whether
 * it wrote.
 */
export async function writeDocumentTypes(schema, document) {
    const output = typesPathFor(document.file);
    const content = generateDocumentTypes(schema, document);
    const existing = await readFile(output, 'utf8').catch(() => null);
    if (existing === content)
        return false;
    await writeFile(output, content);
    return true;
}
