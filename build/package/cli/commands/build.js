// @ts-self-types="./build.d.ts"
import * as path from 'node:path';
import { buildApp } from '../build.js';
import { loadLocalApp } from '../config.js';
import { style, ui } from '../ui.js';
/**
 * `sessions build`: generates the `*.graphql.d.ts` types, then bundles every
 * extension into `.sessions/build/`.
 */
export async function build({ root = process.cwd() } = {}) {
    const app = await loadLocalApp(root);
    if (app.extensions.length === 0) {
        ui.warn(`${app.configuration.name} has no extensions yet. Add a directory with a ${style.code('sessions.extension.json')} under ${style.code('extensions/')}.`);
        return [];
    }
    const built = await buildApp(app);
    ui.heading(`Built ${built.length} extension${built.length === 1 ? '' : 's'}`);
    ui.list(built.flatMap((entry) => entry.targets.map((target) => `${style.bold(entry.extension.configuration.handle)} · ${target.target} → ${path.relative(root, target.scriptPath)} ${style.dim(`(${target.script.length.toLocaleString()} bytes)`)}`)));
    return built;
}
