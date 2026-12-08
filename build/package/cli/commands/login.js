// @ts-self-types="./login.d.ts"
import { createServer, } from 'node:http';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { homedir, hostname } from 'node:os';
import * as path from 'node:path';
import { DeveloperApi } from '../api.js';
import { CREDENTIALS_FILE, readStoredCredentials, sessionsOrigin, writeStoredCredentials, } from '../credentials.js';
import { AUTHORIZE_PATH, HANDOFF_CALLBACK_PATH, HANDOFF_CANCEL_PATH, HANDOFF_READY_PATH, HANDOFF_RELAY_PATH, handoffCode, } from '../handoff.js';
import { PrintableError, style, ui } from '../ui.js';
import { command } from '../invocation.js';
export { AUTHORIZE_PATH };
/**
 * Opens `url` in the default browser. Resolves `false` when there is no
 * browser to open (`BROWSER=none`, or the opener isn't installed); `spawn`
 * reports a missing binary as an `error` event, not a throw.
 */
function openBrowser(url) {
    if (process.env.BROWSER === 'none')
        return Promise.resolve(false);
    const [command, args] = process.platform === 'darwin'
        ? ['open', [url]]
        : process.platform === 'win32'
            ? ['cmd', ['/c', 'start', '', url]]
            : ['xdg-open', [url]];
    return new Promise((resolve) => {
        try {
            const child = spawn(command, args, { stdio: 'ignore', detached: true });
            child.once('error', () => resolve(false));
            child.once('spawn', () => {
                child.unref();
                resolve(true);
            });
        }
        catch {
            resolve(false);
        }
    });
}
function readJson(request) {
    return new Promise((resolve) => {
        let body = '';
        request.on('data', (chunk) => (body += chunk));
        request.on('end', () => {
            try {
                const parsed = JSON.parse(body);
                resolve(typeof parsed === 'object' && parsed != null
                    ? parsed
                    : {});
            }
            catch {
                resolve({});
            }
        });
    });
}
/**
 * The relay window the authorize page opens on this server (see `handoff.ts`).
 * It only talks to `origin`, only to its opener, and only forwards to the
 * handoff paths, as a same-origin POST that needs no CORS or permission.
 */
function relayPage(origin) {
    const paths = [
        HANDOFF_READY_PATH,
        HANDOFF_CALLBACK_PATH,
        HANDOFF_CANCEL_PATH,
    ];
    return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>sessions login</title>
<style>
  /* Dark like the Build page that opens it, so it doesn't flash white. */
  :root { color-scheme: dark; background: #0b0b0d; color: #f2f2f5; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; font: 14px/1.5 system-ui, sans-serif; text-align: center; padding: 1rem; box-sizing: border-box; }
  p { margin: 0; color: #8b8b96; }
  code { font: 0.95em ui-monospace, SFMono-Regular, Menlo, monospace; color: #f2f2f5; }
</style>
<p>Connecting your browser to <code>sessions login</code>…<br>This window closes on its own.</p>
<script>
  const origin = ${JSON.stringify(origin)};
  const paths = ${JSON.stringify(paths)};
  addEventListener('message', async (event) => {
    const request = event.data;
    if (event.origin !== origin || event.source !== window.opener) return;
    if (request == null || request.type !== 'sessions-cli-relay-request') return;
    if (!paths.includes(request.path)) return;
    let status = 0;
    let body = null;
    try {
      const response = await fetch(request.path, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(request.body),
      });
      status = response.status;
      body = await response.json().catch(() => null);
    } catch {}
    window.opener?.postMessage(
      {type: 'sessions-cli-relay-response', id: request.id, status, body},
      origin,
    );
  });
  window.opener?.postMessage({type: 'sessions-cli-relay-ready'}, origin);
</script>
`;
}
function formatRemaining(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
/**
 * `sessions login`: starts a loopback HTTP server, opens the browser on the
 * authorize page with the server's port and a one-time state, and waits for
 * the page to hand a freshly minted token back. The CLI checks the token
 * before it answers, so the page only says "signed in" once this side is.
 * See `handoff.ts` for the whole exchange.
 */
export async function login({ timeoutMs = 5 * 60_000, open = openBrowser, } = {}) {
    const origin = sessionsOrigin();
    const existing = await readStoredCredentials();
    if (existing?.origin === origin) {
        try {
            const user = await new DeveloperApi(existing.token, origin).whoAmI();
            ui.success(`Already signed in as ${style.bold(user.email ?? user.name)} on ${origin}.\n${style.dim('To switch accounts, run')} ${style.code(command('logout'))} ${style.dim('first.')}`);
            return;
        }
        catch {
            // Stored token no longer works; fall through to a fresh sign-in.
        }
    }
    const state = randomBytes(16).toString('base64url');
    const code = handoffCode(state);
    const machine = hostname()
        .replace(/\.local$/, '')
        .slice(0, 64);
    const deadline = Date.now() + timeoutMs;
    console.log(`\n${ui.brand()}  ${style.dim(`· ${new URL(origin).host}`)}\n`);
    let waiting;
    let stopKeys = () => { };
    const signedIn = await new Promise((resolve, reject) => {
        let settled = false;
        const finish = (settle) => {
            if (settled)
                return;
            settled = true;
            clearInterval(ticker);
            clearTimeout(timer);
            waiting?.stop();
            stopKeys();
            server.close();
            settle();
        };
        const headers = {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Allow-Private-Network': 'true',
            'Content-Type': 'application/json',
        };
        const reply = (response, status, body) => response.writeHead(status, headers).end(JSON.stringify(body));
        const server = createServer(async (request, response) => {
            if (request.method === 'GET' && request.url === HANDOFF_RELAY_PATH) {
                response
                    .writeHead(200, {
                    'Content-Type': 'text/html; charset=utf-8',
                    'Cache-Control': 'no-store',
                    'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
                    'Referrer-Policy': 'no-referrer',
                })
                    .end(relayPage(origin));
                return;
            }
            if (request.method === 'OPTIONS') {
                response.writeHead(204, headers).end();
                return;
            }
            const route = request.url;
            if (request.method !== 'POST' ||
                (route !== HANDOFF_READY_PATH &&
                    route !== HANDOFF_CALLBACK_PATH &&
                    route !== HANDOFF_CANCEL_PATH)) {
                reply(response, 404, { ok: false });
                return;
            }
            const body = await readJson(request);
            // A request without this run's state didn't come from the tab this run
            // opened; ignore it whatever it asks for.
            if (body.state !== state || settled) {
                reply(response, 400, { ok: false });
                return;
            }
            if (route === HANDOFF_READY_PATH) {
                reply(response, 200, { ok: true });
                return;
            }
            if (route === HANDOFF_CANCEL_PATH) {
                reply(response, 200, { ok: true });
                finish(() => reject(new PrintableError('Cancelled in the browser. Nothing was stored.')));
                return;
            }
            if (typeof body.token !== 'string' || body.token.length === 0) {
                reply(response, 400, { ok: false });
                return;
            }
            const token = body.token;
            checking = true;
            waiting?.update(waitingText());
            try {
                const user = await new DeveloperApi(token, origin).whoAmI();
                await writeStoredCredentials({
                    token,
                    origin,
                    user: { id: user.id, email: user.email },
                });
                reply(response, 200, {
                    ok: true,
                    user: { name: user.name, email: user.email },
                });
                finish(() => resolve({ token, user }));
            }
            catch (error) {
                // Keep waiting: the page revokes the token it minted and can try
                // again, and this terminal shouldn't have to be restarted for that.
                const message = error instanceof PrintableError
                    ? error.message
                    : 'The token could not be checked.';
                reply(response, 200, {
                    ok: false,
                    error: message,
                });
                checking = false;
                waiting?.stop();
                ui.warn(message);
                waiting = ui.wait(waitingText());
            }
        });
        let checking = false;
        const waitingText = () => checking
            ? 'Checking the token…'
            : `Waiting for the browser ${style.dim(`· ${formatRemaining(deadline - Date.now())} left · Ctrl-C to cancel`)}`;
        const ticker = setInterval(() => waiting?.update(waitingText()), 1000);
        const timer = setTimeout(() => {
            finish(() => reject(new PrintableError(`Timed out waiting for the browser. Run ${style.code(command('login'))} again.`)));
        }, timeoutMs);
        ticker.unref();
        timer.unref();
        server.on('error', (error) => finish(() => reject(error)));
        server.listen(0, '127.0.0.1', async () => {
            const address = server.address();
            if (address == null || typeof address === 'string') {
                finish(() => reject(new Error('Could not open a local port.')));
                return;
            }
            const url = new URL(AUTHORIZE_PATH, origin);
            url.searchParams.set('port', String(address.port));
            url.searchParams.set('state', state);
            // Clipped: the name only labels the token in its owner's list.
            url.searchParams.set('name', `sessions CLI on ${machine}`);
            url.searchParams.set('host', machine);
            // How this run was started, so the page's suggestions match it.
            url.searchParams.set('cli', command());
            // Bold and in the brand's violet: plenty of terminals draw bold no
            // heavier than regular, and this is the one thing to read off here.
            console.log(`  Check that your browser shows this code: ${style.bold(style.violet(code))}\n`);
            const opened = await open(url.href);
            if (opened) {
                console.log(style.dim(`  Your browser is opening. Didn't open? Press o to try again, or visit:`));
            }
            else {
                console.log(`  Open this link to sign in:`);
            }
            console.log(`  ${style.cyan(url.href)}\n`);
            stopKeys = listenForKeys({
                onOpen: () => void open(url.href),
                onCancel: () => finish(() => reject(new PrintableError('Cancelled. Nothing was stored.'))),
            });
            waiting = ui.wait(waitingText());
        });
    });
    ui.success(`Signed in as ${style.bold(signedIn.user.name)}${signedIn.user.email ? ` ${style.dim(`(${signedIn.user.email})`)}` : ''}\n${style.dim(`Token “sessions CLI on ${machine}”, saved to ${path.join('~', path.relative(homedir(), CREDENTIALS_FILE))}`)}`);
    ui.next([
        [command('build'), 'bundle every extension'],
        [command('push'), 'upload a draft version'],
        [command('publish'), 'make it live'],
    ]);
}
/**
 * While waiting, `o` (or Enter) opens the browser again and Ctrl-C cancels
 * cleanly. Only with a terminal on stdin; in CI there is nothing to press.
 */
function listenForKeys({ onOpen, onCancel, }) {
    const { stdin } = process;
    if (!stdin.isTTY)
        return () => { };
    stdin.setRawMode(true);
    stdin.resume();
    const onData = (data) => {
        const key = data.toString();
        if (key === '\u0003')
            onCancel();
        else if (key === 'o' || key === 'O' || key === '\r')
            onOpen();
    };
    stdin.on('data', onData);
    return () => {
        stdin.off('data', onData);
        stdin.setRawMode(false);
        stdin.pause();
    };
}
