// @ts-self-types="./react-dom-shim.d.ts"
/**
 * React DOM probes a few browser details the remote-DOM polyfill in the
 * extension sandbox does not provide — most visibly `element.style`, which it
 * reads at module load to detect vendor-prefixed animation events. This module
 * fills exactly those gaps with inert stand-ins, and is imported by
 * `@sessions/apps/react` *before* `react-dom`, so it runs first. It does
 * nothing in a real browser, where the properties already exist.
 */
// The polyfill's plain elements (`document.createElement('div')`) are
// `Element`s, not `HTMLElement`s, so the shim goes on `Element`.
const elementPrototype = typeof Element === 'undefined' ? undefined : Element.prototype;
if (elementPrototype != null && !('style' in elementPrototype)) {
    const styles = new WeakMap();
    Object.defineProperty(elementPrototype, 'style', {
        configurable: true,
        get() {
            let style = styles.get(this);
            if (style == null) {
                // Styling is the host's job; an extension's inline styles are
                // accepted and dropped.
                style = {
                    setProperty() { },
                    removeProperty() { },
                };
                styles.set(this, style);
            }
            return style;
        },
    });
}
// React DOM walks focus through iframes with `element instanceof
// window.HTMLIFrameElement`; the sandbox has no iframes, so an empty class
// that nothing is an instance of answers correctly.
const scope = globalThis;
for (const target of [scope, scope.window]) {
    if (target != null && typeof target.HTMLIFrameElement !== 'function') {
        target.HTMLIFrameElement = class HTMLIFrameElement {
        };
    }
}
export {};
