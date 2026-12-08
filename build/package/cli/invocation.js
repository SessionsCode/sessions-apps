// @ts-self-types="./invocation.d.ts"
import { existsSync } from 'node:fs';
import * as path from 'node:path';
/**
 * How the developer ran the `sessions` command, so the commands the CLI
 * suggests ("Run `npx sessions publish`…") are ones they can paste back into
 * the same shell. Suggesting `sessions publish` to someone who ran
 * `npx sessions push` sends them to a command their shell can't find.
 *
 * Read in order:
 *
 * 1. **A package manager.** npm, pnpm, yarn and bun set
 *    `npm_config_user_agent` for whatever they launch, and `npm_command` says
 *    how: `npx` / `npm exec` → `exec`, `pnpm exec` → `exec`, a bare
 *    `pnpm sessions` → `run-script` with no lifecycle event. A package.json
 *    script (`npm run push`) is not something to suggest for a different
 *    command, so it gets the manager's own way to run a local bin.
 * 2. **The shell.** bash and zsh set `$_` to the program they ran. Found on
 *    `PATH`, it is plain `sessions`; typed as a path, zsh keeps the typed
 *    `./`/`../` after the working directory, which is given back as typed.
 *    `node path/to/sessions.js` leaves `$_` pointing at `node`.
 * 3. **The script itself** (`argv[1]`), for shells that set no `$_`.
 */
export function detectInvocation({ env = process.env, argv1 = process.argv[1], cwd = process.cwd(), exists = existsSync, } = {}) {
    const manager = /^(npm|pnpm|yarn|bun)\//.exec(env.npm_config_user_agent ?? '')?.[1];
    const command = env.npm_command;
    const script = env.npm_lifecycle_event;
    switch (manager) {
        case 'npm':
            return 'npx sessions';
        case 'pnpm':
            return command === 'run-script' && script == null
                ? 'pnpm sessions'
                : 'pnpm exec sessions';
        case 'yarn':
            return 'yarn sessions';
        case 'bun':
            return 'bunx sessions';
    }
    const pathDirectories = (env.PATH ?? '')
        .split(path.delimiter)
        .filter(Boolean)
        .map((directory) => path.resolve(directory));
    const onPath = (file) => pathDirectories.includes(path.dirname(path.resolve(file)));
    const shellProgram = env._;
    if (shellProgram) {
        const name = path.basename(shellProgram);
        if (name === 'node' || name === 'node.exe') {
            return argv1 ? `node ${shellPath(displayPath(argv1, cwd))}` : 'sessions';
        }
        if (name === 'sessions' || name === 'sessions.js') {
            if (onPath(shellProgram))
                return 'sessions';
            return shellPath(typedPath(binLink(shellProgram, exists), cwd));
        }
    }
    if (argv1 == null || onPath(argv1))
        return 'sessions';
    return shellPath(displayPath(binLink(argv1, exists), cwd));
}
/**
 * pnpm's `node_modules/.bin/sessions` is a shell script that re-runs the
 * package's own `bin/sessions.js`, so by the time the CLI starts, the shell
 * reports that path instead of the one the developer typed. Point back at
 * the `.bin` entry beside it when there is one.
 */
function binLink(file, exists) {
    const match = /^(.*[\\/]node_modules)[\\/]@sessions[\\/]apps[\\/]bin[\\/]sessions\.js$/.exec(file);
    if (match == null)
        return file;
    const link = path.join(match[1], '.bin', 'sessions');
    return exists(link) ? link : file;
}
/** The path as typed, when zsh kept it (`<cwd>/./bin/sessions`). */
function typedPath(program, cwd) {
    const prefix = cwd.endsWith(path.sep) ? cwd : `${cwd}${path.sep}`;
    if (program.startsWith(prefix)) {
        const rest = program.slice(prefix.length);
        if (rest.startsWith(`.${path.sep}`) || rest.startsWith(`..${path.sep}`)) {
            return rest;
        }
    }
    return displayPath(program, cwd);
}
/** Relative to the working directory when that is shorter, else absolute. */
function displayPath(file, cwd) {
    const absolute = path.resolve(cwd, file);
    const relative = path.relative(cwd, absolute);
    if (relative.length >= absolute.length)
        return absolute;
    return relative.startsWith('..') ? relative : `.${path.sep}${relative}`;
}
/** Quotes a path the shell would otherwise split. */
function shellPath(file) {
    return /^[\w./@+:-]+$/.test(file)
        ? file
        : `'${file.replaceAll("'", `'\\''`)}'`;
}
let cached;
/** `sessions <subcommand>`, spelled the way this run was started. */
export function command(subcommand) {
    cached ??= detectInvocation();
    return subcommand ? `${cached} ${subcommand}` : cached;
}
