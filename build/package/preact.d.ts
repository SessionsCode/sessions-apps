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
import { type ComponentChildren, type FunctionComponent } from 'preact';
import { batch, computed, effect, signal, untracked, type ReadonlySignal, type Signal } from '@preact/signals-core';
import type { Api, RenderExtension, TargetApi } from './api.js';
import type { UIExtensionTarget } from './targets.js';
export type * from './framework/components.js';
export type { ExtensionModel } from './framework/model.js';
export type { Api } from './api.js';
export type { UIExtensionTarget } from './targets.js';
export { batch, computed, effect, signal, untracked };
export type { ReadonlySignal, Signal };
/**
 * Declares a target's module, rendered with Preact. Returns the module's
 * default export.
 */
export declare function extension<Target extends UIExtensionTarget, Query = Record<string, unknown>>(target: Target, render: (api: TargetApi<Target, Query>) => ComponentChildren): RenderExtension<Target, Query>;
export declare function extension<Target extends UIExtensionTarget = UIExtensionTarget, Query = Record<string, unknown>>(render: (api: Api<Target, Query>) => ComponentChildren): RenderExtension<Target, Query>;
/** The target's API. Pass the target to get its exact type. */
export declare function useApi<Target extends UIExtensionTarget = UIExtensionTarget, Query = Record<string, unknown>>(): Api<Target, Query>;
/**
 * The current value of a signal; re-renders when it changes. Reading
 * `signal.value` while rendering does the same — this is for a signal you
 * would rather read by hook.
 */
export declare function useSignalValue<Value>(signal: ReadonlySignal<Value>): Value;
/** The target's resolved live query; re-renders when it re-resolves. */
export declare function useQuery<Query = Record<string, unknown>>(): Query;
/** The viewer's locale; re-renders when it changes. */
export declare function useLocale(): string;
/**
 * The extension's `translate`, from the `translations/<locale>.json` files
 * pushed with it: `translate('playlist.save')`,
 * `translate('playlist.count', {count: 3})`. Re-renders when the viewer's
 * locale changes.
 */
export declare function useTranslate(): Api['localization']['translate'];
/**
 * A signal owned by this component, made once with `value`. Write
 * `.value` to re-render whoever reads it.
 */
export declare function useSignal<Value>(value: Value): Signal<Value>;
/**
 * A computed signal owned by this component. `compute` always sees the
 * latest render's closure.
 */
export declare function useComputed<Value>(compute: () => Value): ReadonlySignal<Value>;
/**
 * An effect that re-runs whenever a signal it reads changes, for as long as
 * the component is mounted. It may return a cleanup function.
 */
export declare function useSignalEffect(callback: () => void | (() => void)): void;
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
export declare function useModel<Model, ModelApi extends Api<UIExtensionTarget, unknown> = Api>(create: (api: ModelApi) => Model, dependencies?: readonly unknown[]): Model;
export declare const Stack: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").StackAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Grid: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").GridAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Section: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").SectionAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Heading: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").HeadingAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Text: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").TextAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Link: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").LinkAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Button: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").ButtonAttributes> & import("./preact.js").EventProps<import("./elements.js").ButtonEvents> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Banner: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").BannerAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Badge: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").BadgeAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Image: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").ImageAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Embed: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").EmbedAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Form: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").FormAttributes> & import("./preact.js").EventProps<import("./elements.js").FormEvents> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const TextField: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").TextFieldAttributes> & import("./preact.js").EventProps<import("./elements.js").TextFieldEvents> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Select: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").SelectAttributes> & import("./preact.js").EventProps<import("./elements.js").SelectEvents> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Option: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").OptionAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Switch: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").SwitchAttributes> & import("./preact.js").EventProps<import("./elements.js").SwitchEvents> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const DisclosureGroup: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").DisclosureGroupAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const Disclosure: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").DisclosureAttributes> & import("./preact.js").EventProps<import("./elements.js").DisclosureEvents> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const DetailRow: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").DetailRowAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const DetailRowSkeleton: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").DetailRowSkeletonAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const SkeletonText: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").SkeletonTextAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
export declare const SkeletonHeading: FunctionComponent<import("./preact.js").AttributeProps<import("./elements.js").SkeletonHeadingAttributes> & import("./preact.js").SlotProps & {
    children?: ComponentChildren;
}>;
