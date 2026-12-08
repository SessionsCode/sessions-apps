import { RemoteRootElement, RemoteFragmentElement, type RemoteElement, type RemoteEvent } from '@remote-dom/core/elements';
export { html, h } from '@remote-dom/core/html';
export type { RemoteEvent } from '@remote-dom/core/elements';
export type Gap = 'none' | 'small' | 'base' | 'large';
export type Direction = 'block' | 'inline';
export type Alignment = 'start' | 'center' | 'end' | 'stretch';
export type TextEmphasis = 'subdued' | 'strong';
export type TextTone = 'critical';
export type TextSize = 'small' | 'base';
export type ButtonEmphasis = 'subdued' | 'normal' | 'strong';
export type ButtonTone = 'normal' | 'destructive';
export type ButtonSize = 'normal' | 'small';
/**
 * `caution` is for something in the way (an action that can't happen here),
 * `critical` for something that failed.
 */
export type BannerTone = 'info' | 'caution' | 'positive' | 'critical' | 'celebration';
export type BadgeTone = 'accent' | 'highlight' | 'positive' | 'attention' | 'info' | 'celebration' | 'caution';
export type ImageFit = 'cover' | 'contain';
export type ButtonType = 'button' | 'submit';
export type LabelVisibility = 'visible' | 'hidden';
/** `<sessions-stack>` — lays children out in a column (default) or a row. */
export interface StackAttributes {
    direction?: Direction;
    gap?: Gap;
    align?: Alignment;
}
/** `<sessions-grid>` — an equal-column grid that reflows on narrow containers. */
export interface GridAttributes {
    columns?: '2' | '3' | '4';
    gap?: Gap;
    /** A CSS length; when set the grid fits as many columns as will fit. */
    'min-column-width'?: string;
}
/** `<sessions-text>` — inline text. */
export interface TextAttributes {
    emphasis?: TextEmphasis;
    tone?: TextTone;
    size?: TextSize;
}
/** `<sessions-heading>` — a heading at the level the surrounding section implies. */
export interface HeadingAttributes {
}
/** `<sessions-section>` — a titled group. A child with `slot="action"` renders beside the title. */
export interface SectionAttributes {
    heading?: string;
    /** A subdued line under the heading. */
    secondary?: string;
}
/** `<sessions-button>` — a button, or a link when `to` is set. */
export interface ButtonAttributes {
    /** A URL to open. Absolute URLs open in a new tab. */
    to?: string;
    /**
     * `submit` submits the `<sessions-form>` the button is in (and shows its loading
     * state while the form's `submit` handler runs). Default `button`.
     */
    type?: ButtonType;
    emphasis?: ButtonEmphasis;
    tone?: ButtonTone;
    size?: ButtonSize;
    disabled?: '';
    loading?: '';
    /** An accessible name when the button shows only an icon or a symbol. */
    'aria-label'?: string;
}
export interface ButtonEvents {
    /** The button was pressed. Not fired for a `to` link. */
    click: RemoteEvent<void>;
}
/** `<sessions-link>` — an inline text link. */
export interface LinkAttributes {
    to: string;
}
/**
 * `<sessions-text-field>` — a single-line (or `multiline`) text input. A child with
 * `slot="accessory"` (a small `<sessions-button>`) sits inside the field, at its end.
 */
export interface TextFieldAttributes {
    label?: string;
    /**
     * `hidden` keeps the label for screen readers but draws none; without a
     * `placeholder`, the label shows as the placeholder instead.
     */
    'label-visibility'?: LabelVisibility;
    value?: string;
    placeholder?: string;
    /** The HTML input type: `text`, `email`, `url`, `number`, … */
    type?: string;
    'help-text'?: string;
    error?: string;
    disabled?: '';
    multiline?: '';
    /**
     * Selects the whole value after the person pastes into the field, so a
     * pasted link they got wrong is one keystroke from replaced.
     */
    'select-on-paste'?: '';
}
export interface TextFieldEvents {
    /** Every keystroke; `detail` is the new value. */
    input: RemoteEvent<string>;
    /** The committed value; `detail` is the new value. */
    change: RemoteEvent<string>;
    /** The field gained focus. */
    focus: RemoteEvent<void>;
    /** The field lost focus. */
    blur: RemoteEvent<void>;
}
/**
 * `<sessions-form>` — groups fields so Enter in a field, or an
 * `<sessions-button type="submit">` inside it, submits.
 */
export interface FormAttributes {
    /**
     * The form holds changes the viewer has not saved. While it is set, the
     * host offers a Save for it — the page's own Save where the target has
     * one (a staff page's header, its bottom bar on a phone), saving every
     * dirty form on the page together; elsewhere a compact Save at the form's
     * foot. Draw no submit button of your own. Clear it once the save lands.
     */
    dirty?: '';
}
export interface FormEvents {
    /**
     * The form was submitted: by the host's Save, Enter in a field, or a
     * `<sessions-button type="submit">` inside it. Return a promise to keep the
     * Save (and any submit button) loading until it settles; throw (reject)
     * with a message to say the save failed — the host shows the message, and
     * the form stays dirty.
     */
    submit: RemoteEvent<void>;
}
/** `<sessions-select>` — a dropdown of `<sessions-option>` children. */
export interface SelectAttributes {
    label?: string;
    value?: string;
    'help-text'?: string;
    error?: string;
    disabled?: '';
}
export interface SelectEvents {
    /** `detail` is the newly selected value. */
    change: RemoteEvent<string>;
}
/** `<sessions-option>` — one choice in an `<sessions-select>`. Its text is the label. */
export interface OptionAttributes {
    value: string;
}
/** `<sessions-switch>` — an on/off toggle. */
export interface SwitchAttributes {
    label?: string;
    checked?: '';
    'help-text'?: string;
    disabled?: '';
}
export interface SwitchEvents {
    /** `detail` is the new on/off state. */
    change: RemoteEvent<boolean>;
}
/** `<sessions-banner>` — a callout with a heading and body. */
export interface BannerAttributes {
    heading: string;
    tone?: BannerTone;
}
/** `<sessions-badge>` — a small status label. */
export interface BadgeAttributes {
    tone?: BadgeTone;
}
/** `<sessions-image>` — an image with an accessible description. */
export interface ImageAttributes {
    src: string;
    alt: string;
    /** Intrinsic dimensions, to reserve space before load. */
    width?: string;
    height?: string;
    'aspect-ratio'?: string;
    fit?: ImageFit;
    /**
     * Draws the image in grayscale and dimmed — a logo for something not yet
     * connected. Removing it animates the image back to full colour.
     */
    muted?: '';
}
/**
 * `<sessions-embed>` — a third-party player (a playlist, a video) in a sandboxed
 * frame. Only these origins render: `https://open.spotify.com`,
 * `https://embed.music.apple.com`, `https://www.youtube.com` and
 * `https://www.youtube-nocookie.com`; any other URL renders nothing. It
 * animates open when `src` is set and closed when `src` is removed, so keep
 * the element mounted and change `src`.
 */
export interface EmbedAttributes {
    /** The player URL to frame, on one of the allowed origins. */
    src?: string;
    /** The frame's height in CSS pixels. Default `320`. */
    height?: string;
    /** An accessible name for the frame, e.g. the playlist's service. */
    title?: string;
}
/** `<sessions-disclosure-group>` — stacks `<sessions-disclosure>` rows with dividers between them. */
export interface DisclosureGroupAttributes {
}
/**
 * `<sessions-disclosure>` — a row that expands to reveal its children. A child with
 * `slot="media"` (an `<sessions-image>`) leads the row; one with `slot="accessory"`
 * (an `<sessions-switch>`) sits at its end, and replaces the expand chevron.
 */
export interface DisclosureAttributes {
    title: string;
    subtitle?: string;
    open?: '';
}
export interface DisclosureEvents {
    toggle: RemoteEvent<void>;
}
/**
 * `<sessions-detail-row>` — one row in a list of facts: the rows a
 * `public.session.detail-list.row` target renders. Its text is the title; a
 * child with `slot="icon"` (an `<sessions-image>`) leads it.
 */
export interface DetailRowAttributes {
    /** A subdued line under the title. */
    subtitle?: string;
    /** How many lines the subtitle may wrap to before it ellipsizes. Default `1`. */
    'subtitle-lines'?: '1' | '2';
    /** An `https:` URL the row opens in a new tab, with an outbound-link arrow. */
    href?: string;
}
/**
 * `<sessions-detail-row-skeleton>` — a detail row while its title loads: the icon
 * and subtitle you already know, and a shimmering title.
 */
export interface DetailRowSkeletonAttributes {
    subtitle?: string;
    /** The placeholder title's width, as a CSS length or percentage. Default `40%`. */
    'title-width'?: string;
    /** With no `subtitle`, a placeholder subtitle of this width. */
    'subtitle-width'?: string;
}
/** `<sessions-skeleton-text>` — a text placeholder while data loads. */
export interface SkeletonTextAttributes {
    lines?: string;
    width?: string;
}
/** `<sessions-skeleton-heading>` — a heading placeholder while data loads. */
export interface SkeletonHeadingAttributes {
    width?: string;
}
type Element<Attributes extends object, Events extends object = {}> = RemoteElement<{}, {}, {}, Events> & {
    /** Typed attribute names; read them with `getAttribute`. */
    readonly __attributes?: Attributes;
};
export declare const StackElement: new () => Element<StackAttributes, {}>;
export declare const GridElement: new () => Element<GridAttributes, {}>;
export declare const TextElement: new () => Element<TextAttributes, {}>;
export declare const HeadingElement: new () => Element<HeadingAttributes, {}>;
export declare const SectionElement: new () => Element<SectionAttributes, {}>;
export declare const ButtonElement: new () => Element<ButtonAttributes, ButtonEvents>;
export declare const LinkElement: new () => Element<LinkAttributes, {}>;
export declare const TextFieldElement: new () => Element<TextFieldAttributes, TextFieldEvents>;
export declare const SelectElement: new () => Element<SelectAttributes, SelectEvents>;
export declare const OptionElement: new () => Element<OptionAttributes, {}>;
export declare const SwitchElement: new () => Element<SwitchAttributes, SwitchEvents>;
export declare const BannerElement: new () => Element<BannerAttributes, {}>;
export declare const BadgeElement: new () => Element<BadgeAttributes, {}>;
export declare const ImageElement: new () => Element<ImageAttributes, {}>;
export declare const EmbedElement: new () => Element<EmbedAttributes, {}>;
export declare const FormElement: new () => Element<FormAttributes, FormEvents>;
export declare const DisclosureGroupElement: new () => Element<DisclosureGroupAttributes, {}>;
export declare const DetailRowElement: new () => Element<DetailRowAttributes, {}>;
export declare const DetailRowSkeletonElement: new () => Element<DetailRowSkeletonAttributes, {}>;
export declare const DisclosureElement: new () => Element<DisclosureAttributes, DisclosureEvents>;
export declare const SkeletonTextElement: new () => Element<SkeletonTextAttributes, {}>;
export declare const SkeletonHeadingElement: new () => Element<SkeletonHeadingAttributes, {}>;
export interface Elements {
    'sessions-stack': InstanceType<typeof StackElement>;
    'sessions-grid': InstanceType<typeof GridElement>;
    'sessions-text': InstanceType<typeof TextElement>;
    'sessions-heading': InstanceType<typeof HeadingElement>;
    'sessions-section': InstanceType<typeof SectionElement>;
    'sessions-button': InstanceType<typeof ButtonElement>;
    'sessions-link': InstanceType<typeof LinkElement>;
    'sessions-text-field': InstanceType<typeof TextFieldElement>;
    'sessions-select': InstanceType<typeof SelectElement>;
    'sessions-option': InstanceType<typeof OptionElement>;
    'sessions-switch': InstanceType<typeof SwitchElement>;
    'sessions-banner': InstanceType<typeof BannerElement>;
    'sessions-badge': InstanceType<typeof BadgeElement>;
    'sessions-image': InstanceType<typeof ImageElement>;
    'sessions-embed': InstanceType<typeof EmbedElement>;
    'sessions-form': InstanceType<typeof FormElement>;
    'sessions-disclosure-group': InstanceType<typeof DisclosureGroupElement>;
    'sessions-disclosure': InstanceType<typeof DisclosureElement>;
    'sessions-detail-row': InstanceType<typeof DetailRowElement>;
    'sessions-detail-row-skeleton': InstanceType<typeof DetailRowSkeletonElement>;
    'sessions-skeleton-text': InstanceType<typeof SkeletonTextElement>;
    'sessions-skeleton-heading': InstanceType<typeof SkeletonHeadingElement>;
    'remote-root': RemoteRootElement;
    'remote-fragment': RemoteFragmentElement;
}
export type ElementName = keyof Elements;
export { ELEMENT_NAMES, ELEMENT_DEFINITIONS, type ElementDefinition, type ElementTagName, } from './element-definitions.ts';
declare global {
    interface HTMLElementTagNameMap extends Elements {
    }
}
