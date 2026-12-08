/** Where `sessions login` keeps the developer token. */
export declare const CREDENTIALS_DIRECTORY: string;
export declare const CREDENTIALS_FILE: string;
/** The Sessions origin the CLI talks to; overridable for a preview or local dev. */
export declare function sessionsOrigin(): string;
export interface StoredCredentials {
    readonly token: string;
    readonly origin: string;
    readonly user: {
        readonly id: string;
        readonly email: string | null;
    };
}
/**
 * The token to use: `SESSIONS_ACCESS_TOKEN` when set (CI), else the stored
 * credentials for the current origin.
 */
export declare function resolveToken(): Promise<{
    token: string;
    source: 'environment' | 'stored';
} | null>;
export declare function readStoredCredentials(): Promise<StoredCredentials | null>;
export declare function writeStoredCredentials(credentials: StoredCredentials): Promise<void>;
export declare function clearStoredCredentials(): Promise<void>;
