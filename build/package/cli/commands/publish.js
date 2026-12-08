// @ts-self-types="./publish.d.ts"
import { DeveloperApi } from '../api.js';
import { loadLocalApp } from '../config.js';
import { PrintableError, style, ui } from '../ui.js';
import { command } from '../invocation.js';
/**
 * `sessions publish`: makes the most recently pushed version of every
 * extension the one businesses run.
 */
export async function publish({ root = process.cwd() } = {}) {
    const app = await loadLocalApp(root);
    const api = await DeveloperApi.fromCredentials({ verify: true });
    const remoteApp = await api.findApp(app.configuration.handle);
    if (remoteApp == null) {
        throw new PrintableError(`No app with the handle ${style.code(app.configuration.handle)} exists yet. Run ${style.code(command('push'))} first.`);
    }
    const published = [];
    for (const extension of app.extensions) {
        const remote = remoteApp.extensions.find((candidate) => candidate.handle === extension.configuration.handle);
        if (remote?.latestVersion == null) {
            throw new PrintableError(`Extension ${style.code(extension.configuration.handle)} has never been pushed. Run ${style.code(command('push'))} first.`);
        }
        if (remote.latestVersion.status === 'published') {
            published.push(`${style.bold(remote.handle)} → version ${remote.latestVersion.number} ${style.dim('(already live)')}`);
            continue;
        }
        const version = await api.publishVersion(remote.latestVersion.id);
        published.push(`${style.bold(remote.handle)} → version ${version.number} ${style.dim('(live)')}`);
    }
    ui.heading('Published');
    ui.list(published);
}
