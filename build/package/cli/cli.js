// @ts-self-types="./cli.d.ts"
import { readFileSync } from 'node:fs';
import { command } from './invocation.js';
import { PACKAGE_NAMES } from './package-names.js';
import { PrintableError, closest, style, ui } from './ui.js';
const DOCS_URL = 'https://go.sessions.website/build/apps/cli';
const COMMANDS = {
    login: {
        summary: 'Sign in with your Sessions account (opens a browser)',
        description: () => 'Opens your browser to sign in, then stores a developer token for this machine in ~/.sessions/credentials.json.',
        docs: 'auth',
    },
    logout: {
        summary: 'Revoke and forget the stored developer token',
        description: () => `Revokes the token ${command('login')} stored on this machine and deletes it.`,
        docs: 'auth',
    },
    whoami: {
        summary: 'Show the signed-in developer',
        description: () => `Shows who the current token belongs to, and whether it came from SESSIONS_ACCESS_TOKEN or ${command('login')}.`,
        docs: 'auth',
    },
    types: {
        summary: 'Validate .graphql documents and write their .graphql.d.ts',
        description: () => 'Checks every .graphql document in your extensions against the extension API and writes a .graphql.d.ts beside each. build and push run this first.',
        docs: 'graphql',
    },
    build: {
        summary: 'Type and bundle every extension into .sessions/build/',
        description: () => 'Generates types, then bundles each extension target into .sessions/build/<extension>/.',
        docs: 'commands',
    },
    push: {
        summary: 'Upload a new draft version of every extension',
        description: () => 'Builds every extension and uploads a new draft version of each, with its translations. Uploads the app icon when it changed. Businesses see nothing until you publish.',
        flags: [
            {
                name: '--publish',
                description: 'Publish each version right after pushing it',
            },
        ],
        docs: 'commands',
    },
    publish: {
        summary: 'Make the latest pushed versions live',
        description: () => 'Publishes the most recently pushed version of every extension, so businesses that installed the app run it.',
        docs: 'commands',
    },
};
const COMMAND_NAMES = Object.keys(COMMANDS);
const HELP_FLAGS = new Set(['--help', '-h']);
const VERSION_FLAGS = new Set(['--version', '-v']);
/**
 * The package version. The source runs from `source/cli/`, the published
 * build from `build/package/cli/`, so look one level further up when the
 * nearer `package.json` isn't there.
 */
function version() {
    for (const path of ['../../package.json', '../../../package.json']) {
        try {
            const parsed = JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
            if (PACKAGE_NAMES.has(parsed.name ?? '') && parsed.version) {
                return parsed.version;
            }
        }
        catch {
            // Try the next location.
        }
    }
    return 'unknown';
}
function usage() {
    const width = Math.max(...COMMAND_NAMES.map((name) => name.length)) + 4;
    const commands = COMMAND_NAMES.map((name) => `  ${style.cyan(name.padEnd(width))}${COMMANDS[name].summary}`).join('\n');
    return `${ui.brand(version())}

${style.bold('Usage')}  ${command('<command>')} [options]

${commands}

  Run ${style.code(command('<command> --help'))} for a command's options.

${style.bold('Environment')}
  ${style.cyan('SESSIONS_ACCESS_TOKEN')}  A developer token, for CI (skips the stored login)
  ${style.cyan('SESSIONS_API_URL')}       The Sessions origin ${style.dim('(default https://go.sessions.website)')}
  ${style.cyan('BROWSER')}                Set to ${style.code('none')} to have ${style.code(command('login'))} print its link instead

${style.dim(`Docs: ${DOCS_URL}`)}`;
}
function commandUsage(name) {
    const entry = COMMANDS[name];
    const flags = entry.flags ?? [];
    const signature = [
        command(name),
        ...flags.map((flag) => style.dim(`[${flag.name}]`)),
    ].join(' ');
    const rows = [
        ...flags.map((flag) => [flag.name, flag.description]),
        ['-h, --help', 'Show this help'],
    ];
    const width = Math.max(...rows.map(([flag]) => flag.length)) + 3;
    return `${style.bold(signature)}

${entry.description()}

${rows.map(([flag, description]) => `  ${style.cyan(flag.padEnd(width))}${description}`).join('\n')}

${style.dim(`Docs: ${DOCS_URL}#${entry.docs}`)}`;
}
export async function main(argv) {
    const [input, ...rest] = argv;
    if (input == null || HELP_FLAGS.has(input)) {
        console.log(usage());
        return;
    }
    if (VERSION_FLAGS.has(input)) {
        console.log(version());
        return;
    }
    if (!COMMAND_NAMES.includes(input)) {
        const suggestion = closest(input, COMMAND_NAMES);
        throw new PrintableError(`Unknown command ${style.code(input)}.${suggestion ? ` Did you mean ${style.code(suggestion)}?` : ''}\n${style.dim(`Commands: ${COMMAND_NAMES.join(' ')}`)}`);
    }
    const name = input;
    const known = COMMANDS[name].flags ?? [];
    if (rest.some((arg) => HELP_FLAGS.has(arg))) {
        console.log(commandUsage(name));
        return;
    }
    // Every command is checked before it runs, so `--help` never signs you in
    // and a misspelt `--publish` never pushes a draft you didn't mean to.
    for (const arg of rest) {
        if (known.some((flag) => flag.name === arg))
            continue;
        const isFlag = arg.startsWith('-');
        const suggestion = isFlag
            ? closest(arg, known.map((flag) => flag.name))
            : undefined;
        throw new PrintableError(`${isFlag ? 'Unknown option' : 'Unexpected argument'} ${style.code(arg)} for ${style.code(command(name))}.${suggestion ? ` Did you mean ${style.code(suggestion)}?` : ''}\n${style.dim(`Run ${command(`${name} --help`)} for its options.`)}`);
    }
    const flags = new Set(rest);
    switch (name) {
        case 'login': {
            const { login } = await import('./commands/login.js');
            await login();
            break;
        }
        case 'logout': {
            const { logout } = await import('./commands/logout.js');
            await logout();
            break;
        }
        case 'whoami': {
            const { whoami } = await import('./commands/whoami.js');
            await whoami();
            break;
        }
        case 'types': {
            const { types } = await import('./commands/types.js');
            await types();
            break;
        }
        case 'build': {
            const { build } = await import('./commands/build.js');
            await build();
            break;
        }
        case 'push': {
            const { push } = await import('./commands/push.js');
            await push({ publish: flags.has('--publish') });
            break;
        }
        case 'publish': {
            const { publish } = await import('./commands/publish.js');
            await publish();
            break;
        }
    }
}
main(process.argv.slice(2)).catch((error) => {
    if (error instanceof PrintableError) {
        ui.error(error.message);
    }
    else {
        ui.error('Something went wrong.');
        console.error(error);
    }
    process.exitCode = 1;
});
