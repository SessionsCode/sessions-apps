// @ts-self-types="./logout.d.ts"
import { DeveloperApi } from '../api.js';
import { clearStoredCredentials, readStoredCredentials } from '../credentials.js';
import { ui } from '../ui.js';
/** `sessions logout`: revokes the stored token on the server and forgets it. */
export async function logout() {
    const stored = await readStoredCredentials();
    if (stored == null) {
        ui.info('You are not signed in.');
        return;
    }
    try {
        const api = new DeveloperApi(stored.token, stored.origin);
        const tokens = await api.run(`query SessionsCliTokens { me { developerAccessTokens { id keyPrefix } } }`);
        const own = tokens.me?.developerAccessTokens.find((token) => stored.token.startsWith(token.keyPrefix));
        if (own)
            await api.revokeToken(own.id);
    }
    catch {
        // The token may already be revoked; forgetting it locally is what matters.
    }
    await clearStoredCredentials();
    ui.success('Signed out.');
}
