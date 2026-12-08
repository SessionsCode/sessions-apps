import type { Plugin } from 'esbuild';
import { type DocumentNode, type GraphQLSchema, type OperationDefinitionNode } from 'graphql';
import { type UIExtensionTarget } from '../targets.js';
import { PrintableError } from './ui.js';
/** Where the packed package keeps the extension API schema. */
export declare const PACKAGED_SCHEMA_PATH = "schema/extensions.graphql";
/**
 * The extension API schema's SDL file: the copy packed into `schema/` for an
 * installed package, or, while the package runs from the source tree it is
 * developed in, the schema's source itself, so the CLI never validates
 * against a stale copy.
 */
export declare function extensionSchemaPath(): string;
/** Parses (once per path) the extension API schema. */
export declare function loadExtensionSchema(schemaPath?: string): GraphQLSchema;
export type OperationKind = 'query' | 'mutation' | 'subscription';
export interface GraphQLDocumentFile {
    readonly file: string;
    readonly document: DocumentNode;
    readonly operation: OperationDefinitionNode;
    /** The operation's name: `mutation SavePlaylist` → `SavePlaylist`. */
    readonly name: string;
    readonly kind: OperationKind;
    /** The document with comments and insignificant whitespace removed. */
    readonly source: string;
}
export interface GraphQLDiagnostic {
    readonly file: string;
    readonly line?: number;
    readonly column?: number;
    readonly lineText?: string;
    readonly message: string;
}
/** One or more problems with `.graphql` documents, each with its location. */
export declare class GraphQLDocumentError extends PrintableError {
    readonly diagnostics: readonly GraphQLDiagnostic[];
    constructor(diagnostics: readonly GraphQLDiagnostic[]);
}
/**
 * Parses and validates one `.graphql` document against the extension API:
 * exactly one named operation (plus any fragments it uses), valid for the
 * schema. Throws a {@link GraphQLDocumentError} with file:line:column for each
 * problem.
 */
export declare function parseGraphQLDocument(schema: GraphQLSchema, file: string, text: string): GraphQLDocumentFile;
/** Reads, parses and validates a `.graphql` file. */
export declare function readGraphQLDocument(schema: GraphQLSchema, file: string): Promise<{
    document: GraphQLDocumentFile;
    text: string;
}>;
/**
 * Checks that a document is an operation `target` may run: a buyer-facing
 * (`public.*`) target is read-only, so a mutation imported by its module —
 * which would ship to buyers and fail at runtime — is a build error, and no
 * target runs subscriptions.
 */
export declare function assertOperationAllowed(document: GraphQLDocumentFile, text: string, target: UIExtensionTarget): void;
/**
 * Lets a module `import savePlaylist from './SavePlaylistMutation.graphql'`:
 * each document is validated against the extension API schema at build time
 * and becomes `{source, name}` — what `api.mutate` takes. A mutation imported
 * (directly or not) by a read-only target's module fails the build.
 */
export declare function graphqlPlugin({ schema, target, }: {
    schema: GraphQLSchema;
    target: UIExtensionTarget;
}): Plugin;
/** `SavePlaylist` (a mutation) → `SavePlaylistMutation`. */
export declare function operationTypeName(document: GraphQLDocumentFile): string;
/** The `*.graphql.d.ts` path beside a document. */
export declare function typesPathFor(file: string): string;
/**
 * The `*.graphql.d.ts` for one document: `<Name>Data`, `<Name>Variables`, and
 * a default export typed as a `GraphQLDocument` carrying both — so
 * `api.mutate(savePlaylist, {variables})` checks the variables and types
 * `result.data`, and `useQuery<SessionPlaylistQueryData>()` needs no
 * hand-written interface.
 */
export declare function generateDocumentTypes(schema: GraphQLSchema, document: GraphQLDocumentFile): string;
/**
 * Writes the `*.graphql.d.ts` beside `file`, unless it already says exactly
 * that (so a watcher or `tsc --build` doesn't see a change). Returns whether
 * it wrote.
 */
export declare function writeDocumentTypes(schema: GraphQLSchema, document: GraphQLDocumentFile): Promise<boolean>;
