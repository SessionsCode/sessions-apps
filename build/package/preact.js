// @ts-self-types="./preact.d.ts"
/**
 * `@sessions/apps/preact` — write an extension as Preact components, with the
 * same patterns as Sessions' own Preact code: signals are first-class (a
 * component that reads `signal.value` while rendering re-renders when it
 * changes), and an extension's state and actions live in one memoized model
 * object, made with {@link useModel}.
 *
 * @example
 * import {extension, useApi, useModel, signal, Stack, Text, Button} from '@sessions/apps/preact';
 *
 * export default extension('business.session.details.block', () => <Playlist />);
 *
 * class PlaylistModel {
 *   readonly #saving = signal(false);
 *   constructor(private readonly api: Api<'business.session.details.block', Query>) {}
 *   get name() { return this.api.query.value.session.activity.name; }
 *   get saving() { return this.#saving.value; }
 *   async save() { … }
 * }
 *
 * function Playlist() {
 *   const model = useModel((api) => new PlaylistModel(api));
 *   return (
 *     <Stack gap="small">
 *       <Text>{model.name}</Text>
 *       <Button loading={model.saving} onClick={() => model.save()}>Save</Button>
 *     </Stack>
 *   );
 * }
 *
 * `preact` is an optional peer dependency of `@sessions/apps`; install it
 * alongside to use this entry.
 */
import { createContext, h, options, render, } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, } from 'preact/hooks';
import { batch, computed, effect, signal, untracked, } from '@preact/signals-core';
import { attachEvents, handledEvents, syncAttributes, } from './framework/components.js';
import { createFrameworkExtension } from './framework/runtime.js';
export { batch, computed, effect, signal, untracked };
const ApiContext = createContext(null);
export function extension(targetOrRender, maybeRender) {
    return createFrameworkExtension(targetOrRender, maybeRender, (root, api, node) => {
        trackSignalsInRender();
        render(h(ApiContext.Provider, { value: api }, node), root);
    });
}
const TRACKING = Symbol('sessions.signals.tracking');
let tracking = false;
/**
 * Makes every component re-render when a signal it read while rendering
 * changes — what `@preact/signals` does for Sessions' own components, built
 * on the public `effect()` so it needs no second signals library: each
 * render runs inside an effect that records the signals read, and the first
 * change to any of them schedules the component's next render (which tracks
 * afresh). Installed once, when the first extension mounts.
 */
function trackSignalsInRender() {
    if (tracking)
        return;
    tracking = true;
    const internals = options;
    const previousRender = internals.__r;
    internals.__r = (vnode) => {
        const component = vnode.__c;
        if (component != null &&
            typeof vnode.type === 'function' &&
            component[TRACKING] == null) {
            track(component);
        }
        previousRender?.(vnode);
    };
    const previousUnmount = internals.unmount;
    internals.unmount = (vnode) => {
        const component = vnode.__c;
        component?.[TRACKING]?.dispose?.();
        previousUnmount?.(vnode);
    };
}
function track(component) {
    const state = {};
    component[TRACKING] = state;
    const renderComponent = component.render;
    component.render = function (...args) {
        state.dispose?.();
        let rendering = true;
        let result;
        let failure;
        state.dispose = effect(() => {
            if (!rendering) {
                // A signal read during the last render changed. The next render
                // replaces this effect with one tracking what that render reads.
                component.forceUpdate();
                return;
            }
            rendering = false;
            try {
                result = renderComponent.apply(this, args);
            }
            catch (error) {
                failure = { error };
            }
        });
        if (failure)
            throw failure.error;
        return result;
    };
}
// #endregion
// #region Hooks
/** The target's API. Pass the target to get its exact type. */
export function useApi() {
    const api = useContext(ApiContext);
    if (api == null) {
        throw new Error('useApi() must be called inside a component rendered by extension() from @sessions/apps/preact.');
    }
    return api;
}
/**
 * The current value of a signal; re-renders when it changes. Reading
 * `signal.value` while rendering does the same — this is for a signal you
 * would rather read by hook.
 */
export function useSignalValue(signal) {
    const [value, setValue] = useState(() => signal.peek());
    useEffect(() => signal.subscribe(setValue), [signal]);
    return value;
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
 * pushed with it: `translate('playlist.save')`,
 * `translate('playlist.count', {count: 3})`. Re-renders when the viewer's
 * locale changes.
 */
export function useTranslate() {
    const { localization } = useApi();
    useSignalValue(localization.locale);
    return localization.translate;
}
/**
 * A signal owned by this component, made once with `value`. Write
 * `.value` to re-render whoever reads it.
 */
export function useSignal(value) {
    return useMemo(() => signal(value), []);
}
/**
 * A computed signal owned by this component. `compute` always sees the
 * latest render's closure.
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
 * The extension's model: one object, made once from the API, that holds its
 * state as signals and its actions as methods — the way Sessions' own pages
 * keep theirs (`useAppContextModel` in the Sessions web app). Components read
 * the model's signals while rendering and re-render when they change.
 *
 * When the model has a `start({signal})` method it is called after the first
 * render, and the signal aborts when the component unmounts (or
 * `dependencies` change and a new model replaces it).
 *
 * @example
 * const model = useModel((api) => new PlaylistModel(api));
 *
 * @example Annotate the parameter to type the API for one target
 * type PlaylistApi = Api<'business.session.details.block', PlaylistQuery>;
 * const model = useModel((api: PlaylistApi) => new PlaylistModel(api));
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
// #endregion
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
