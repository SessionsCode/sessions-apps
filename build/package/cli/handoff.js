// @ts-self-types="./handoff.d.ts"
/**
 * The contract between `sessions login` and the browser page that finishes it
 * (the authorize page on the Sessions `go` host). Shared by both sides so the
 * paths, the message shapes and the matching code can't drift. No Node
 * imports: the page bundles this file too.
 *
 * The handoff, in order:
 *
 * 1. The CLI listens on a loopback port and opens {@link AUTHORIZE_PATH} with
 *    `port`, a one-time `state`, the token `name`, the machine's `host`, and
 *    `cli`, how the developer ran the command (`npx sessions`), so the page
 *    suggests commands in the same form.
 * 2. Both sides show {@link handoffCode}`(state)`, so the developer can see
 *    the tab belongs to the terminal they are looking at.
 * 3. On Authorize, the page POSTs `{state}` to {@link HANDOFF_READY_PATH}
 *    first. Only once the CLI answers does the page mint a token, so a closed
 *    terminal or a blocked connection never leaves a stray token behind.
 * 4. The page POSTs `{state, token}` to {@link HANDOFF_CALLBACK_PATH}. The CLI
 *    checks the token against the API before answering, and answers with who
 *    it signed in as or why it could not. When it could not, the page revokes
 *    the token it minted.
 * 5. Cancel POSTs `{state}` to {@link HANDOFF_CANCEL_PATH}, and the CLI stops
 *    waiting.
 *
 * The POSTs go through a relay window. Safari upgrades an `https` page's
 * `fetch` to `http://127.0.0.1` to `https` and fails it, and Chrome asks for
 * a local-network permission first; a top-level window on the loopback origin
 * has neither problem. So on Authorize (and Cancel), inside the click, the
 * page opens {@link HANDOFF_RELAY_PATH}. The relay announces itself with a
 * {@link HandoffRelayReady} message, then makes each {@link HandoffRelayRequest}
 * as a same-origin POST and posts back a {@link HandoffRelayResponse}. Both
 * sides check the other's origin. A CLI from before the relay never says
 * ready, and the page falls back to `fetch`.
 */
/** The path on the Sessions `go` host that finishes `sessions login`. */
export const AUTHORIZE_PATH = '/build/cli/authorize';
export const HANDOFF_READY_PATH = '/ready';
export const HANDOFF_CALLBACK_PATH = '/callback';
export const HANDOFF_CANCEL_PATH = '/cancel';
export const HANDOFF_RELAY_PATH = '/relay';
/** No 0/O or 1/I/L: the code is read off one screen and checked on another. */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/**
 * A short code derived from the handoff `state`, shown in the terminal and on
 * the page so the two can be matched by eye (`K7Q-4MX`). It is not a secret
 * and proves nothing on its own; the `state` check is what binds the page to
 * the listener. It only makes that binding visible.
 */
export function handoffCode(state) {
    // FNV-1a, twice with different offsets, for 6 characters from 31.
    let first = 0x811c9dc5;
    let second = 0x01000193;
    for (let index = 0; index < state.length; index++) {
        const char = state.charCodeAt(index);
        first = Math.imul(first ^ char, 0x01000193) >>> 0;
        second = Math.imul(second ^ char, 0x811c9dc5) >>> 0;
    }
    let code = '';
    for (const hash of [first, second]) {
        let remaining = hash;
        for (let index = 0; index < 3; index++) {
            code += CODE_ALPHABET[remaining % CODE_ALPHABET.length];
            remaining = Math.floor(remaining / CODE_ALPHABET.length);
        }
    }
    return `${code.slice(0, 3)}-${code.slice(3)}`;
}
