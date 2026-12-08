// @ts-self-types="./elements.d.ts"
/**
 * The element set a UI extension renders with. Each `sessions-*` element is a
 * remote-DOM custom element: the extension builds a tree of them in its
 * sandbox (with `document.createElement`, the `html` helper, or a framework
 * that targets the DOM), and the host renders each one as the matching
 * Sessions design-system component — so an extension looks native in the
 * admin, on the public page, and in a business's own embedded schedule.
 *
 * Every element is configured through **attributes** (strings; a boolean
 * attribute is on when present) and reacts through **events**. Importing this
 * module registers the elements; the sandbox does it for you.
 */
import { ELEMENT_DEFINITIONS } from './element-definitions.js';
import { createRemoteElement, RemoteRootElement, RemoteFragmentElement, } from '@remote-dom/core/elements';
export { html, h } from '@remote-dom/core/html';
function define(name) {
    const { attributes, events, slots } = ELEMENT_DEFINITIONS[name];
    const constructor = createRemoteElement({
        attributes: attributes,
        events: events,
        slots: slots,
    });
    if (typeof customElements !== 'undefined' && !customElements.get(name)) {
        customElements.define(name, constructor);
    }
    return constructor;
}
export const StackElement = define('sessions-stack');
export const GridElement = define('sessions-grid');
export const TextElement = define('sessions-text');
export const HeadingElement = define('sessions-heading');
export const SectionElement = define('sessions-section');
export const ButtonElement = define('sessions-button');
export const LinkElement = define('sessions-link');
export const TextFieldElement = define('sessions-text-field');
export const SelectElement = define('sessions-select');
export const OptionElement = define('sessions-option');
export const SwitchElement = define('sessions-switch');
export const BannerElement = define('sessions-banner');
export const BadgeElement = define('sessions-badge');
export const ImageElement = define('sessions-image');
export const EmbedElement = define('sessions-embed');
export const FormElement = define('sessions-form');
export const DisclosureGroupElement = define('sessions-disclosure-group');
export const DetailRowElement = define('sessions-detail-row');
export const DetailRowSkeletonElement = define('sessions-detail-row-skeleton');
export const DisclosureElement = define('sessions-disclosure');
export const SkeletonTextElement = define('sessions-skeleton-text');
export const SkeletonHeadingElement = define('sessions-skeleton-heading');
if (typeof customElements !== 'undefined') {
    if (!customElements.get('remote-root')) {
        customElements.define('remote-root', RemoteRootElement);
    }
    if (!customElements.get('remote-fragment')) {
        customElements.define('remote-fragment', RemoteFragmentElement);
    }
}
export { ELEMENT_NAMES, ELEMENT_DEFINITIONS, } from './element-definitions.js';
// #endregion
