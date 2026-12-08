import { AUTHORIZE_PATH } from '../handoff.ts';
export { AUTHORIZE_PATH };
/**
 * `sessions login`: starts a loopback HTTP server, opens the browser on the
 * authorize page with the server's port and a one-time state, and waits for
 * the page to hand a freshly minted token back. The CLI checks the token
 * before it answers, so the page only says "signed in" once this side is.
 * See `handoff.ts` for the whole exchange.
 */
export declare function login({ timeoutMs, open, }?: {
    timeoutMs?: number;
    open?: (url: string) => Promise<boolean>;
}): Promise<void>;
