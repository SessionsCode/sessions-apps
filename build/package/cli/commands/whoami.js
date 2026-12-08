// @ts-self-types="./whoami.d.ts"
import { DeveloperApi } from '../api.js';
import { resolveToken } from '../credentials.js';
import { style, ui } from '../ui.js';
import { command } from '../invocation.js';
/** `sessions whoami`: who the current token is. */
export async function whoami() {
    const api = await DeveloperApi.fromCredentials({ verify: true });
    const user = await api.whoAmI();
    const resolved = await resolveToken();
    ui.success(`${style.bold(user.email ?? user.name)} on ${api.origin}\n${style.dim(resolved?.source === 'environment'
        ? 'Using SESSIONS_ACCESS_TOKEN.'
        : `Using the token ${command('login')} stored on this machine.`)}`);
}
