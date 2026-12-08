import type { RenderExtension, RenderTarget } from './api.js';
import type { UIExtensionTarget } from './targets.js';
/**
 * Declares a target's module. The module's default export *is* the returned
 * function; naming the target gives you that target's typed `api`, and a
 * runtime check that the module is mounted where you meant.
 *
 * @example
 * import {extension} from '@sessions/apps';
 *
 * export default extension('public.session.detail-list.row', (root, api) => {
 *   api.session.id;   // typed: this target renders beside a session
 *   api.mutate;       // type error: public targets are read-only
 * });
 *
 * @example Typing the live query
 * import {extension, type Api} from '@sessions/apps';
 *
 * interface Data { session: {activity: {name: string}} }
 *
 * export default extension(
 *   'public.session.detail-list.row',
 *   (root, api: Api<'public.session.detail-list.row', Data>) => {
 *     api.query.value.session.activity.name;
 *   },
 * );
 */
export declare function extension<Target extends UIExtensionTarget, Query = Record<string, unknown>>(target: Target, render: RenderTarget<Target, Query>): RenderExtension<Target, Query>;
export declare function extension<Target extends UIExtensionTarget = UIExtensionTarget, Query = Record<string, unknown>>(render: RenderExtension<Target, Query>): RenderExtension<Target, Query>;
