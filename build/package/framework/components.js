// @ts-self-types="./components.d.ts"
import { ELEMENT_DEFINITIONS, } from '../element-definitions.js';
function camelCase(name) {
    return name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}
function eventProp(event) {
    return `on${event[0].toUpperCase()}${event.slice(1)}`;
}
/**
 * Brings an element's attributes (and `slot`) in line with a component's
 * current props: sets what is present, removes what is not.
 */
export function syncAttributes(element, tag, props) {
    const definition = ELEMENT_DEFINITIONS[tag];
    const booleans = new Set(definition.booleanAttributes);
    for (const attribute of definition.attributes) {
        const value = props[camelCase(attribute)];
        if (booleans.has(attribute)) {
            if (value)
                element.setAttribute(attribute, '');
            else
                element.removeAttribute(attribute);
        }
        else if (value == null || value === false) {
            element.removeAttribute(attribute);
        }
        else {
            element.setAttribute(attribute, String(value));
        }
    }
    const slot = props.slot;
    if (typeof slot === 'string')
        element.setAttribute('slot', slot);
    else
        element.removeAttribute('slot');
}
/**
 * The element's events the props have a handler for, as a stable key —
 * `"blur,input"`. Components re-attach listeners only when this changes.
 */
export function handledEvents(tag, props) {
    return ELEMENT_DEFINITIONS[tag].events
        .filter((event) => typeof props[eventProp(event)] === 'function')
        .join(',');
}
/**
 * Attaches a listener for each event the props handle (see
 * {@link handledEvents}), each calling the *current* prop handler with the
 * event's `detail`. Returns the detach function. Read the props through
 * `current()` so a re-render's new handler is used without re-attaching.
 *
 * Only handled events get a listener, because a remote listener is visible to
 * the host: a button with a `click` listener is drawn as one that runs
 * something (and shows a loading state while it does), which would stop an
 * `<sessions-button type="submit">` with no `onClick` from submitting its form.
 */
export function attachEvents(element, tag, current) {
    const definition = ELEMENT_DEFINITIONS[tag];
    const detach = [];
    const handled = new Set(handledEvents(tag, current()).split(','));
    for (const event of definition.events) {
        if (!handled.has(event))
            continue;
        const prop = eventProp(event);
        const listener = (domEvent) => {
            const handler = current()[prop];
            if (typeof handler !== 'function')
                return;
            const result = handler(domEvent.detail);
            // A remote event can carry an async result back to the host (a button
            // shows its loading state while the promise is pending).
            if (result instanceof Promise && 'respondWith' in domEvent) {
                domEvent.respondWith(result);
            }
        };
        element.addEventListener(event, listener);
        detach.push(() => element.removeEventListener(event, listener));
    }
    return () => {
        for (const remove of detach)
            remove();
    };
}
/** Component name → element tag, in documentation order. */
export const COMPONENT_TAGS = {
    Stack: 'sessions-stack',
    Grid: 'sessions-grid',
    Section: 'sessions-section',
    Heading: 'sessions-heading',
    Text: 'sessions-text',
    Link: 'sessions-link',
    Button: 'sessions-button',
    Banner: 'sessions-banner',
    Badge: 'sessions-badge',
    Image: 'sessions-image',
    Embed: 'sessions-embed',
    Form: 'sessions-form',
    TextField: 'sessions-text-field',
    Select: 'sessions-select',
    Option: 'sessions-option',
    Switch: 'sessions-switch',
    DisclosureGroup: 'sessions-disclosure-group',
    Disclosure: 'sessions-disclosure',
    DetailRow: 'sessions-detail-row',
    DetailRowSkeleton: 'sessions-detail-row-skeleton',
    SkeletonText: 'sessions-skeleton-text',
    SkeletonHeading: 'sessions-skeleton-heading',
};
