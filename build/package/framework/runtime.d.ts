import type { Api, RenderExtension } from '../api.js';
import type { UIExtensionTarget } from '../targets.js';
/**
 * Shared by the Preact and React `extension()`: resolve the overloads, and
 * hand the framework the root and the target's API (with its signals adopted
 * into this copy of `@preact/signals-core` — see {@link adoptSignals}).
 */
export declare function createFrameworkExtension<Node>(targetOrRender: UIExtensionTarget | ((api: Api) => Node), maybeRender: ((api: Api) => Node) | undefined, mount: (root: Element, api: Api, node: Node) => void): RenderExtension;
/**
 * The sandbox hands the API's signals (`api.query`,
 * `api.localization.locale`) over from its own copy of
 * `@preact/signals-core`; the extension's bundle carries another. A signal
 * from one copy is invisible to the other's `computed`, `effect` and
 * render tracking — `.subscribe()` is the only bridge. This mirrors each
 * foreign signal into a read-only signal of the copy the extension uses,
 * so `api.query.value` in a component, a `computed` or a model is tracked
 * like any signal the extension makes itself.
 */
export declare function adoptSignals<T extends Api>(api: T): T;
