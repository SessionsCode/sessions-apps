import { DeveloperApi, type RemoteApp } from '../api.ts';
import { type LocalApp } from '../config.ts';
/**
 * Finds the production app for the local one by handle, creating it on the
 * first push, and keeps its name and description in step with the config.
 */
export declare function syncApp(api: DeveloperApi, app: LocalApp): Promise<RemoteApp>;
/**
 * Uploads the icon `sessions.app.json` names and sets it on the app — only
 * when the app has none or the file changed since this project last uploaded
 * it (a content hash in `.sessions/state.json`).
 */
export declare function syncIcon(api: DeveloperApi, app: LocalApp, remote: RemoteApp): Promise<RemoteApp>;
/**
 * `sessions push`: generates types and builds every extension, creates any
 * the app doesn't have yet, uploads the app icon if it changed, and uploads a
 * new draft version of each extension with its translations. Nothing changes for
 * businesses until `sessions publish`.
 */
export declare function push({ root, publish, }?: {
    root?: string;
    publish?: boolean;
}): Promise<void>;
