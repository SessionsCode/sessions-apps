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
export declare function detectInvocation({ env, argv1, cwd, exists, }?: {
    env?: NodeJS.ProcessEnv;
    argv1?: string;
    cwd?: string;
    exists?: (file: string) => boolean;
}): string;
/** `sessions <subcommand>`, spelled the way this run was started. */
export declare function command(subcommand?: string): string;
