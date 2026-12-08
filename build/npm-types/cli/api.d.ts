import { PrintableError } from './ui.ts';
export interface GraphQLResult<Data> {
    data?: Data | null;
    errors?: {
        message: string;
    }[];
}
export interface OperationError {
    field: string | null;
    message: string;
}
/** The token is missing, revoked or not a developer token at all. */
export declare class InvalidTokenError extends PrintableError {
}
/**
 * A minimal GraphQL client over `fetch` for the public API, authenticated
 * with the developer token. The operations the CLI needs are small enough to
 * carry inline, typed by hand — the CLI is a leaf and has no codegen step.
 */
export declare class DeveloperApi {
    #private;
    readonly origin: string;
    constructor(token: string, origin?: string);
    /**
     * The API as the current developer. With `verify`, the token is checked
     * up front, so a command that builds before it uploads fails before the
     * build rather than halfway through the upload, with an error that says
     * which token was wrong.
     */
    static fromCredentials({ verify, }?: {
        verify?: boolean;
    }): Promise<DeveloperApi>;
    run<Data>(query: string, variables?: Record<string, unknown>): Promise<Data>;
    whoAmI(): Promise<{
        id: string;
        name: string;
        email: string | null;
    }>;
    findApp(handle: string): Promise<RemoteApp | null>;
    createApp(input: {
        handle: string;
        name: string;
        description?: string;
    }): Promise<RemoteApp>;
    updateApp(input: {
        id: string;
        name?: string;
        description?: string;
        /** An uploaded `Image` id (from {@link uploadImage}). */
        icon?: string;
    }): Promise<RemoteApp>;
    /**
     * Uploads an image to `POST /api/upload` as the token's user, returning the
     * stored `Image`'s global id.
     */
    uploadImage(file: {
        bytes: Uint8Array;
        contentType: string;
        filename: string;
    }): Promise<{
        id: string;
        url: string;
    }>;
    createExtension(input: {
        app: string;
        handle: string;
        name: string;
        description?: string;
    }): Promise<RemoteExtension>;
    updateExtension(input: {
        id: string;
        name?: string;
        description?: string;
    }): Promise<RemoteExtension>;
    pushVersion(input: {
        extension: string;
        apiVersion: string;
        targets: {
            target: string;
            script: string;
            query: string | null;
        }[];
        /** `translations/<locale>.json`, one entry per locale. */
        translations?: {
            locale: string;
            strings: unknown;
        }[];
    }): Promise<RemoteVersion>;
    publishVersion(id: string): Promise<RemoteVersion>;
    revokeToken(id: string): Promise<void>;
}
export interface RemoteVersion {
    id: string;
    number: number;
    status: 'draft' | 'published' | 'superseded';
    targets: {
        target: string;
        query: string | null;
        scriptUrl: string;
    }[];
}
export interface RemoteExtension {
    id: string;
    handle: string;
    name: string;
    description: string | null;
    latestVersion: RemoteVersion | null;
    activeVersion: {
        id: string;
        number: number;
    } | null;
}
export interface RemoteApp {
    id: string;
    handle: string;
    name: string;
    description: string | null;
    icon: {
        id: string;
    } | null;
    extensions: RemoteExtension[];
}
