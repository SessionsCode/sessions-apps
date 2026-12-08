// @ts-self-types="./runtime.d.ts"
import { computed, signal, Signal, } from '@preact/signals-core';
import { extension as extensionForDom } from '../extension.js';
/**
 * Shared by the Preact and React `extension()`: resolve the overloads, and
 * hand the framework the root and the target's API (with its signals adopted
 * into this copy of `@preact/signals-core` — see {@link adoptSignals}).
 */
export function createFrameworkExtension(targetOrRender, maybeRender, mount) {
    const renderNode = typeof targetOrRender === 'function' ? targetOrRender : maybeRender;
    const renderDom = (root, api) => {
        const adopted = adoptSignals(api);
        mount(root, adopted, renderNode(adopted));
    };
    return typeof targetOrRender === 'string'
        ? extensionForDom(targetOrRender, renderDom)
        : renderDom;
}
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
export function adoptSignals(api) {
    const localization = api.localization;
    return {
        ...api,
        query: adopt(api.query),
        ...(localization == null
            ? {}
            : { localization: { ...localization, locale: adopt(localization.locale) } }),
    };
}
function adopt(foreign) {
    if (foreign == null || foreign instanceof Signal) {
        return foreign;
    }
    const local = signal(foreign.peek());
    foreign.subscribe((value) => {
        local.value = value;
    });
    return computed(() => local.value);
}
