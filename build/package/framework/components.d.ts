/**
 * The framework-neutral half of the Preact and React components: how a
 * component's props map onto its `sessions-*` element's attributes, slot and event
 * listeners, and the prop types derived from the element definitions.
 */
import type { RemoteEvent } from '@remote-dom/core/elements';
import { type ElementTagName } from '../element-definitions.ts';
import type { BadgeAttributes, BannerAttributes, ButtonAttributes, ButtonEvents, DetailRowAttributes, DetailRowSkeletonAttributes, DisclosureAttributes, DisclosureEvents, DisclosureGroupAttributes, EmbedAttributes, FormAttributes, FormEvents, GridAttributes, HeadingAttributes, ImageAttributes, LinkAttributes, OptionAttributes, SectionAttributes, SelectAttributes, SelectEvents, SkeletonHeadingAttributes, SkeletonTextAttributes, StackAttributes, SwitchAttributes, SwitchEvents, TextAttributes, TextFieldAttributes, TextFieldEvents } from '../elements.ts';
type CamelCase<S extends string> = S extends `${infer Head}-${infer Tail}` ? `${Head}${Capitalize<CamelCase<Tail>>}` : S;
/**
 * Component props for an element's attributes: kebab-case attribute names
 * become camelCase props, a presence-only attribute (`disabled?: ''`) becomes a
 * boolean, and a numeric-looking attribute also takes a number.
 */
export type AttributeProps<Attributes> = {
    [Key in keyof Attributes as CamelCase<Key & string>]: Exclude<Attributes[Key], undefined> extends '' ? boolean : Attributes[Key];
};
/** `onClick`, `onChange`, … — called with the event's `detail`. */
export type EventProps<Events> = {
    [Key in keyof Events as `on${Capitalize<Key & string>}`]?: (detail: Events[Key] extends RemoteEvent<infer Detail> ? Detail : never) => void | Promise<void>;
};
export interface SlotProps {
    /**
     * Places the element in a named slot of its parent: `action` on a section,
     * `media` / `accessory` on a disclosure, `accessory` on a text field, `icon`
     * on a detail row.
     */
    slot?: string;
}
export type StackProps = AttributeProps<StackAttributes> & SlotProps;
export type GridProps = AttributeProps<GridAttributes> & SlotProps;
export type SectionProps = AttributeProps<SectionAttributes> & SlotProps;
export type HeadingProps = AttributeProps<HeadingAttributes> & SlotProps;
export type TextProps = AttributeProps<TextAttributes> & SlotProps;
export type LinkProps = AttributeProps<LinkAttributes> & SlotProps;
export type ButtonProps = AttributeProps<ButtonAttributes> & EventProps<ButtonEvents> & SlotProps;
export type BannerProps = AttributeProps<BannerAttributes> & SlotProps;
export type BadgeProps = AttributeProps<BadgeAttributes> & SlotProps;
export type ImageProps = AttributeProps<ImageAttributes> & SlotProps;
export type EmbedProps = AttributeProps<EmbedAttributes> & SlotProps;
export type FormProps = AttributeProps<FormAttributes> & EventProps<FormEvents> & SlotProps;
export type TextFieldProps = AttributeProps<TextFieldAttributes> & EventProps<TextFieldEvents> & SlotProps;
export type SelectProps = AttributeProps<SelectAttributes> & EventProps<SelectEvents> & SlotProps;
export type OptionProps = AttributeProps<OptionAttributes> & SlotProps;
export type SwitchProps = AttributeProps<SwitchAttributes> & EventProps<SwitchEvents> & SlotProps;
export type DisclosureGroupProps = AttributeProps<DisclosureGroupAttributes> & SlotProps;
export type DisclosureProps = AttributeProps<DisclosureAttributes> & EventProps<DisclosureEvents> & SlotProps;
export type DetailRowProps = AttributeProps<DetailRowAttributes> & SlotProps;
export type DetailRowSkeletonProps = AttributeProps<DetailRowSkeletonAttributes> & SlotProps;
export type SkeletonTextProps = AttributeProps<SkeletonTextAttributes> & SlotProps;
export type SkeletonHeadingProps = AttributeProps<SkeletonHeadingAttributes> & SlotProps;
/**
 * Brings an element's attributes (and `slot`) in line with a component's
 * current props: sets what is present, removes what is not.
 */
export declare function syncAttributes(element: Element, tag: ElementTagName, props: Record<string, unknown>): void;
/**
 * The element's events the props have a handler for, as a stable key —
 * `"blur,input"`. Components re-attach listeners only when this changes.
 */
export declare function handledEvents(tag: ElementTagName, props: Record<string, unknown>): string;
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
export declare function attachEvents(element: Element, tag: ElementTagName, current: () => Record<string, unknown>): () => void;
/** Component name → element tag, in documentation order. */
export declare const COMPONENT_TAGS: {
    readonly Stack: 'sessions-stack';
    readonly Grid: 'sessions-grid';
    readonly Section: 'sessions-section';
    readonly Heading: 'sessions-heading';
    readonly Text: 'sessions-text';
    readonly Link: 'sessions-link';
    readonly Button: 'sessions-button';
    readonly Banner: 'sessions-banner';
    readonly Badge: 'sessions-badge';
    readonly Image: 'sessions-image';
    readonly Embed: 'sessions-embed';
    readonly Form: 'sessions-form';
    readonly TextField: 'sessions-text-field';
    readonly Select: 'sessions-select';
    readonly Option: 'sessions-option';
    readonly Switch: 'sessions-switch';
    readonly DisclosureGroup: 'sessions-disclosure-group';
    readonly Disclosure: 'sessions-disclosure';
    readonly DetailRow: 'sessions-detail-row';
    readonly DetailRowSkeleton: 'sessions-detail-row-skeleton';
    readonly SkeletonText: 'sessions-skeleton-text';
    readonly SkeletonHeading: 'sessions-skeleton-heading';
};
export {};
