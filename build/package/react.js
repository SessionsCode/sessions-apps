// @ts-self-types="./react.d.ts"
/**
 * `@sessions/apps/react` — write an extension as React components.
 *
 * @example
 * import {extension, useApi, useQuery, Stack, Text, Button} from '@sessions/apps/react';
 *
 * export default extension('business.session.details.block', () => <Playlist />);
 *
 * function Playlist() {
 *   const api = useApi<'business.session.details.block'>();
 *   const {session} = useQuery<{session: {activity: {name: string}}}>();
 *   return (
 *     <Stack gap="small">
 *       <Text>{session.activity.name}</Text>
 *       <Button onClick={() => api.ui.toast('Saved')}>Save</Button>
 *     </Stack>
 *   );
 * }
 *
 * `react` and `react-dom` are optional peer dependencies of `@sessions/apps`; install them
 * alongside to use this entry.
 */
// Must come before react-dom: fills the DOM details it probes at load.
import './framework/react-dom-shim.js';
import { createContext, createElement as h, useContext, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, } from 'react';
import { createRoot } from 'react-dom/client';
import { batch, computed, effect, signal, untracked, } from '@preact/signals-core';
import { attachEvents, handledEvents, syncAttributes, } from './framework/components.js';
import { createFrameworkExtension } from './framework/runtime.js';
export { batch, computed, effect, signal, untracked };
const ApiContext = createContext(null);
export function extension(targetOrRender, maybeRender) {
    return createFrameworkExtension(targetOrRender, maybeRender, (root, api, node) => {
        createRoot(root).render(h(ApiContext.Provider, { value: api }, node));
    });
}
/** The target's API. Pass the target to get its exact type. */
export function useApi() {
    const api = useContext(ApiContext);
    if (api == null) {
        throw new Error('useApi() must be called inside a component rendered by extension() from @sessions/apps/react.');
    }
    return api;
}
/**
 * The current value of a signal; re-renders when it changes. React does not
 * track `signal.value` reads in render the way `@sessions/apps/preact` does,
 * so read signals — and anything computed from them — through this hook.
 */
export function useSignalValue(signal) {
    return useSyncExternalStore((onChange) => signal.subscribe(onChange), () => signal.peek());
}
/** The target's resolved live query; re-renders when it re-resolves. */
export function useQuery() {
    return useSignalValue(useApi().query);
}
/** The viewer's locale; re-renders when it changes. */
export function useLocale() {
    return useSignalValue(useApi().localization.locale);
}
/**
 * The extension's `translate`, from the `translations/<locale>.json` files
 * pushed with it. Re-renders when the viewer's locale changes.
 */
export function useTranslate() {
    const { localization } = useApi();
    useSignalValue(localization.locale);
    return localization.translate;
}
/** A signal owned by this component, made once with `value`. */
export function useSignal(value) {
    return useMemo(() => signal(value), []);
}
/**
 * A computed signal owned by this component. Read it with
 * {@link useSignalValue} to re-render when it changes.
 */
export function useComputed(compute) {
    const latest = useRef(compute);
    latest.current = compute;
    return useMemo(() => computed(() => latest.current()), []);
}
/**
 * An effect that re-runs whenever a signal it reads changes, for as long as
 * the component is mounted. It may return a cleanup function.
 */
export function useSignalEffect(callback) {
    const latest = useRef(callback);
    latest.current = callback;
    useEffect(() => effect(() => latest.current()), []);
}
const NO_DEPENDENCIES = [];
/**
 * The extension's model: one object, made once from the API, holding its
 * state as signals and its actions as methods. When it has a
 * `start({signal})` method it is called after mount, and the signal aborts on
 * unmount. Read its signals with {@link useSignalValue}.
 */
export function useModel(create, dependencies = NO_DEPENDENCIES) {
    const api = useApi();
    const model = useMemo(() => untracked(() => create(api)), [api, ...dependencies]);
    useEffect(() => {
        const start = model?.start;
        if (typeof start !== 'function')
            return;
        const controller = new AbortController();
        void start.call(model, { signal: controller.signal });
        return () => controller.abort();
    }, [model]);
    return model;
}
function component(tag, displayName) {
    function Component(props) {
        const ref = useRef(null);
        const latest = useRef(props);
        latest.current = props;
        useLayoutEffect(() => {
            if (ref.current) {
                syncAttributes(ref.current, tag, props);
            }
        });
        // Re-attached only when the set of handled events changes.
        const handled = handledEvents(tag, props);
        useLayoutEffect(() => {
            const element = ref.current;
            if (element == null)
                return;
            return attachEvents(element, tag, () => latest.current);
        }, [handled]);
        return h(tag, { ref }, props.children);
    }
    Component.displayName = displayName;
    return Component;
}
export const Stack = component('sessions-stack', 'Stack');
export const Grid = component('sessions-grid', 'Grid');
export const Section = component('sessions-section', 'Section');
export const Heading = component('sessions-heading', 'Heading');
export const Text = component('sessions-text', 'Text');
export const Link = component('sessions-link', 'Link');
export const Button = component('sessions-button', 'Button');
export const Banner = component('sessions-banner', 'Banner');
export const Badge = component('sessions-badge', 'Badge');
export const Image = component('sessions-image', 'Image');
export const Embed = component('sessions-embed', 'Embed');
export const Form = component('sessions-form', 'Form');
export const TextField = component('sessions-text-field', 'TextField');
export const Select = component('sessions-select', 'Select');
export const Option = component('sessions-option', 'Option');
export const Switch = component('sessions-switch', 'Switch');
export const DisclosureGroup = component('sessions-disclosure-group', 'DisclosureGroup');
export const Disclosure = component('sessions-disclosure', 'Disclosure');
export const DetailRow = component('sessions-detail-row', 'DetailRow');
export const DetailRowSkeleton = component('sessions-detail-row-skeleton', 'DetailRowSkeleton');
export const SkeletonText = component('sessions-skeleton-text', 'SkeletonText');
export const SkeletonHeading = component('sessions-skeleton-heading', 'SkeletonHeading');
