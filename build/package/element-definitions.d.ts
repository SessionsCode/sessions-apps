/**
 * The element set as plain data: each `sessions-*` element's attributes (which of
 * them are boolean), events and slots. No DOM here, so the element
 * registrations (`elements.ts`), the Preact and React components, and the docs
 * can all read the same definition anywhere.
 */
export interface ElementDefinition {
    readonly attributes: readonly string[];
    /** Attributes that are on when present (`disabled`, `checked`, …). */
    readonly booleanAttributes: readonly string[];
    readonly events: readonly string[];
    readonly slots: readonly string[];
}
export declare const ELEMENT_DEFINITIONS: {
    readonly 'sessions-stack': ElementDefinition;
    readonly 'sessions-grid': ElementDefinition;
    readonly 'sessions-section': ElementDefinition;
    readonly 'sessions-heading': ElementDefinition;
    readonly 'sessions-text': ElementDefinition;
    readonly 'sessions-link': ElementDefinition;
    readonly 'sessions-button': ElementDefinition;
    readonly 'sessions-banner': ElementDefinition;
    readonly 'sessions-badge': ElementDefinition;
    readonly 'sessions-image': ElementDefinition;
    readonly 'sessions-embed': ElementDefinition;
    readonly 'sessions-form': ElementDefinition;
    readonly 'sessions-text-field': ElementDefinition;
    readonly 'sessions-select': ElementDefinition;
    readonly 'sessions-option': ElementDefinition;
    readonly 'sessions-switch': ElementDefinition;
    readonly 'sessions-disclosure-group': ElementDefinition;
    readonly 'sessions-disclosure': ElementDefinition;
    readonly 'sessions-detail-row': ElementDefinition;
    readonly 'sessions-detail-row-skeleton': ElementDefinition;
    readonly 'sessions-skeleton-text': ElementDefinition;
    readonly 'sessions-skeleton-heading': ElementDefinition;
};
export type ElementTagName = keyof typeof ELEMENT_DEFINITIONS;
/** Every `sessions-*` element name, in documentation order. */
export declare const ELEMENT_NAMES: readonly ElementTagName[];
