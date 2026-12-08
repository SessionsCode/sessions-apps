// @ts-self-types="./credentials.d.ts"
import { homedir } from 'node:os';
import * as path from 'node:path';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
/** Where `sessions login` keeps the developer token. */
export const CREDENTIALS_DIRECTORY = path.join(homedir(), '.sessions');
export const CREDENTIALS_FILE = path.join(CREDENTIALS_DIRECTORY, 'credentials.json');
/** The Sessions origin the CLI talks to; overridable for a preview or local dev. */
export function sessionsOrigin() {
    return (process.env.SESSIONS_API_URL || 'https://go.sessions.website').replace(/\/$/, '');
}
/**
 * The token to use: `SESSIONS_ACCESS_TOKEN` when set (CI), else the stored
 * credentials for the current origin.
 */
export async function resolveToken() {
    const fromEnvironment = process.env.SESSIONS_ACCESS_TOKEN?.trim();
    if (fromEnvironment)
        return { token: fromEnvironment, source: 'environment' };
    const stored = await readStoredCredentials();
    if (stored == null || stored.origin !== sessionsOrigin())
        return null;
    return { token: stored.token, source: 'stored' };
}
export async function readStoredCredentials() {
    try {
        const parsed = JSON.parse(await readFile(CREDENTIALS_FILE, 'utf8'));
        if (typeof parsed === 'object' &&
            parsed != null &&
            typeof parsed.token === 'string' &&
            typeof parsed.origin === 'string') {
            return parsed;
        }
        return null;
    }
    catch {
        return null;
    }
}
export async function writeStoredCredentials(credentials) {
    await mkdir(CREDENTIALS_DIRECTORY, { recursive: true, mode: 0o700 });
    await writeFile(CREDENTIALS_FILE, JSON.stringify(credentials, null, 2) + '\n', {
        mode: 0o600,
    });
}
export async function clearStoredCredentials() {
    await rm(CREDENTIALS_FILE, { force: true });
}
