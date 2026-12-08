// @ts-self-types="./types.d.ts"
import * as path from 'node:path';
import { generateAppTypes } from '../build.js';
import { loadLocalApp } from '../config.js';
import { style, ui } from '../ui.js';
/**
 * `sessions types`: validates every `.graphql` document in the app's
 * extensions against the extension API and writes a `*.graphql.d.ts` beside
 * each. `sessions build` and `sessions push` run it first, too.
 */
export async function types({ root = process.cwd() } = {}) {
    const app = await loadLocalApp(root);
    const generated = await generateAppTypes(app);
    if (generated.length === 0) {
        ui.info(`No ${style.code('.graphql')} documents in ${app.configuration.name}'s extensions.`);
        return generated;
    }
    ui.heading(`Typed ${generated.length} document${generated.length === 1 ? '' : 's'}`);
    ui.list(generated.map(({ document, output, written }) => `${style.bold(document.name)} ${style.dim(document.kind)} → ${path.relative(root, output)}${written ? '' : style.dim(' (unchanged)')}`));
    return generated;
}
