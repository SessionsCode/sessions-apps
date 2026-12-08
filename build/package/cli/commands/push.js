// @ts-self-types="./push.d.ts"
import * as path from 'node:path';
import { DeveloperApi } from '../api.js';
import { buildApp } from '../build.js';
import { loadLocalApp } from '../config.js';
import { iconChanged, readIcon, rememberIcon } from '../icon.js';
import { style, ui } from '../ui.js';
import { command } from '../invocation.js';
/**
 * Finds the production app for the local one by handle, creating it on the
 * first push, and keeps its name and description in step with the config.
 */
export async function syncApp(api, app) {
    const { handle, name, description } = app.configuration;
    let remote = await api.findApp(handle);
    if (remote == null) {
        ui.info(`Creating app ${style.bold(handle)}…`);
        remote = await api.createApp({ handle, name, description });
        return syncIcon(api, app, remote);
    }
    if (remote.name !== name ||
        (remote.description ?? undefined) !== description) {
        remote = await api.updateApp({
            id: remote.id,
            name,
            description: description ?? '',
        });
    }
    return syncIcon(api, app, remote);
}
/**
 * Uploads the icon `sessions.app.json` names and sets it on the app — only
 * when the app has none or the file changed since this project last uploaded
 * it (a content hash in `.sessions/state.json`).
 */
export async function syncIcon(api, app, remote) {
    if (app.iconPath == null)
        return remote;
    const icon = await readIcon(app.iconPath);
    const changed = await iconChanged(app.root, {
        origin: api.origin,
        appId: remote.id,
        hash: icon.hash,
        remoteHasIcon: remote.icon != null,
    });
    if (!changed)
        return remote;
    if (icon.width != null && icon.width !== icon.height) {
        ui.warn(`The icon is ${icon.width}×${icon.height}. Square icons (at least 512×512) look best; Sessions crops others.`);
    }
    ui.info(`Uploading the icon ${style.dim(`(${path.basename(icon.path)})`)}…`);
    const image = await api.uploadImage({
        bytes: icon.bytes,
        contentType: icon.contentType,
        filename: path.basename(icon.path),
    });
    const updated = await api.updateApp({ id: remote.id, icon: image.id });
    await rememberIcon(app.root, {
        origin: api.origin,
        appId: remote.id,
        hash: icon.hash,
    });
    return updated;
}
/**
 * `sessions push`: generates types and builds every extension, creates any
 * the app doesn't have yet, uploads the app icon if it changed, and uploads a
 * new draft version of each extension with its translations. Nothing changes for
 * businesses until `sessions publish`.
 */
export async function push({ root = process.cwd(), publish = false, } = {}) {
    const app = await loadLocalApp(root);
    if (app.extensions.length === 0) {
        ui.warn('Nothing to push: the app has no extensions.');
        return;
    }
    const api = await DeveloperApi.fromCredentials({ verify: true });
    const built = await buildApp(app);
    const remoteApp = await syncApp(api, app);
    const pushed = [];
    for (const entry of built) {
        const { handle, name, description } = entry.extension.configuration;
        let remote = remoteApp.extensions.find((extension) => extension.handle === handle);
        if (remote == null) {
            remote = await api.createExtension({
                app: remoteApp.id,
                handle,
                name,
                description,
            });
        }
        else if (remote.name !== name ||
            (remote.description ?? undefined) !== description) {
            remote = await api.updateExtension({
                id: remote.id,
                name,
                description: description ?? '',
            });
        }
        let version = await api.pushVersion({
            extension: remote.id,
            apiVersion: entry.apiVersion,
            targets: entry.targets.map(({ target, script, query }) => ({
                target,
                script,
                query,
            })),
            translations: entry.translations.map(({ locale, strings }) => ({
                locale,
                strings,
            })),
        });
        if (publish) {
            version = await api.publishVersion(version.id);
        }
        pushed.push(`${style.bold(handle)} → version ${version.number} ${style.dim(`(${version.status})`)}`);
    }
    ui.heading(publish ? 'Pushed and published' : 'Pushed');
    ui.list(pushed);
    if (!publish) {
        ui.blank();
        ui.info(`Run ${style.code(command('publish'))} to make these versions live.`);
    }
}
