// @ts-self-types="./element-definitions.d.ts"
function element({ attributes = [], booleanAttributes = [], events = [], slots = [], }) {
    return {
        attributes: [...attributes, ...booleanAttributes],
        booleanAttributes,
        events,
        slots,
    };
}
export const ELEMENT_DEFINITIONS = {
    'sessions-stack': element({ attributes: ['direction', 'gap', 'align'] }),
    'sessions-grid': element({
        attributes: ['columns', 'gap', 'min-column-width'],
    }),
    'sessions-section': element({
        attributes: ['heading', 'secondary'],
        slots: ['action'],
    }),
    'sessions-heading': element({}),
    'sessions-text': element({ attributes: ['emphasis', 'tone', 'size'] }),
    'sessions-link': element({ attributes: ['to'] }),
    'sessions-button': element({
        attributes: ['to', 'type', 'emphasis', 'tone', 'size', 'aria-label'],
        booleanAttributes: ['disabled', 'loading'],
        events: ['click'],
    }),
    'sessions-banner': element({ attributes: ['heading', 'tone'] }),
    'sessions-badge': element({ attributes: ['tone'] }),
    'sessions-image': element({
        attributes: ['src', 'alt', 'width', 'height', 'aspect-ratio', 'fit'],
        booleanAttributes: ['muted'],
    }),
    'sessions-embed': element({ attributes: ['src', 'height', 'title'] }),
    'sessions-form': element({
        booleanAttributes: ['dirty'],
        events: ['submit'],
    }),
    'sessions-text-field': element({
        attributes: [
            'label',
            'label-visibility',
            'value',
            'placeholder',
            'type',
            'help-text',
            'error',
        ],
        booleanAttributes: ['disabled', 'multiline', 'select-on-paste'],
        events: ['input', 'change', 'focus', 'blur'],
        slots: ['accessory'],
    }),
    'sessions-select': element({
        attributes: ['label', 'value', 'help-text', 'error'],
        booleanAttributes: ['disabled'],
        events: ['change'],
    }),
    'sessions-option': element({ attributes: ['value'] }),
    'sessions-switch': element({
        attributes: ['label', 'help-text'],
        booleanAttributes: ['checked', 'disabled'],
        events: ['change'],
    }),
    'sessions-disclosure-group': element({}),
    'sessions-disclosure': element({
        attributes: ['title', 'subtitle'],
        booleanAttributes: ['open'],
        events: ['toggle'],
        slots: ['media', 'accessory'],
    }),
    'sessions-detail-row': element({
        attributes: ['subtitle', 'subtitle-lines', 'href'],
        slots: ['icon'],
    }),
    'sessions-detail-row-skeleton': element({
        attributes: ['subtitle', 'title-width', 'subtitle-width'],
        slots: ['icon'],
    }),
    'sessions-skeleton-text': element({ attributes: ['lines', 'width'] }),
    'sessions-skeleton-heading': element({ attributes: ['width'] }),
};
/** Every `sessions-*` element name, in documentation order. */
export const ELEMENT_NAMES = Object.keys(ELEMENT_DEFINITIONS);
