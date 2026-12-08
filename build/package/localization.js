// @ts-self-types="./localization.d.ts"
/**
 * An extension's own translated strings, and the pure logic that reads them:
 * locale fallback, `{{name}}` placeholders and `Intl.PluralRules` plurals. No
 * DOM, no signals — the sandbox wires it to `api.localization.locale`, and it
 * is equally usable in a test or a build step.
 *
 * Developers put `translations/<locale>.json` beside an extension (`en.json`,
 * `fr.json`, `fr-CA.json`, …). The CLI pushes them with each version, the
 * host hands the whole `{locale: strings}` map to the sandbox, and
 * `api.localization.translate(key, replacements)` resolves a key for the
 * viewer's locale. The file conventions match Sessions' own translations:
 *
 * ```json
 * {
 *   "save": "Save",
 *   "playlist": {
 *     "connected": "Connected to {{service}}",
 *     "tracks": {"one": "{{count}} track", "other": "{{count}} tracks"}
 *   }
 * }
 * ```
 *
 * - A key is a dot path into the nested objects: `playlist.connected`.
 * - `{{name}}` is replaced by `replacements.name` (numbers are formatted for
 *   the locale); a placeholder with no replacement is left as written.
 * - An object whose keys are `Intl.PluralRules` categories (`zero`, `one`,
 *   `two`, `few`, `many`, `other`) is a plural: `replacements.count` selects
 *   the category for the locale, falling back to `other`.
 * - Fallback: the exact locale (`fr-CA`), then its language (`fr`), then `en`,
 *   then the key itself — so a missing string shows its key rather than
 *   nothing, and is easy to spot.
 */
/** The locale every extension falls back to last. */
export const FALLBACK_LOCALE = 'en';
const PLURAL_CATEGORIES = new Set([
    'zero',
    'one',
    'two',
    'few',
    'many',
    'other',
]);
/**
 * The locales to look a key up in, most specific first: `fr-CA` → `fr-CA`,
 * `fr`, `en`. Matching ignores case, so `fr-ca` finds `fr-CA` strings.
 */
export function translationLocales(translations, locale) {
    if (translations == null)
        return [];
    const available = Object.keys(translations);
    const find = (wanted) => available.find((tag) => tag.toLowerCase() === wanted.toLowerCase());
    const chain = [];
    const add = (tag) => {
        if (tag != null && !chain.includes(tag))
            chain.push(tag);
    };
    const subtags = locale.split('-');
    // `zh-Hant-TW` → `zh-Hant-TW`, `zh-Hant`, `zh`.
    for (let length = subtags.length; length > 0; length -= 1) {
        add(find(subtags.slice(0, length).join('-')));
    }
    add(find(FALLBACK_LOCALE));
    return chain;
}
function lookup(dictionary, key) {
    // A literal key wins, so a flat file (`{"playlist.connected": "…"}`) works
    // as well as a nested one.
    if (Object.hasOwn(dictionary, key))
        return dictionary[key];
    let current = dictionary;
    for (const part of key.split('.')) {
        if (current == null || typeof current !== 'object')
            return undefined;
        current = Object.hasOwn(current, part) ? current[part] : undefined;
    }
    return current;
}
function isPlural(value) {
    const keys = Object.keys(value);
    return (keys.length > 0 &&
        keys.every((key) => PLURAL_CATEGORIES.has(key)) &&
        keys.every((key) => typeof value[key] === 'string'));
}
function selectPlural(value, locale, count) {
    let category;
    try {
        category = new Intl.PluralRules(locale).select(count);
    }
    catch {
        category = 'other';
    }
    const selected = value[category] ?? value['other'];
    return typeof selected === 'string' ? selected : undefined;
}
function formatReplacement(value, locale) {
    if (typeof value === 'string')
        return value;
    try {
        return new Intl.NumberFormat(locale).format(value);
    }
    catch {
        return String(value);
    }
}
/** Fill a string's `{{name}}` placeholders. */
export function interpolate(template, replacements, locale) {
    if (replacements == null)
        return template;
    return template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (match, name) => Object.hasOwn(replacements, name)
        ? formatReplacement(replacements[name], locale)
        : match);
}
/**
 * Resolve `key` for `locale`: the first locale in the fallback chain that
 * holds a usable string (a string, or a plural with a `count` to select by),
 * with its placeholders filled. The key itself when none does.
 */
export function translate(translations, locale, key, replacements) {
    for (const tag of translationLocales(translations, locale)) {
        const value = lookup(translations[tag], key);
        if (typeof value === 'string') {
            return interpolate(value, replacements, tag);
        }
        if (value != null && isPlural(value)) {
            const count = replacements?.['count'];
            if (typeof count !== 'number')
                continue;
            const selected = selectPlural(value, tag, count);
            if (selected != null)
                return interpolate(selected, replacements, tag);
        }
    }
    return key;
}
/** `translate`, bound to one set of translations and a locale getter. */
export function createTranslate(translations, locale) {
    return (key, replacements) => translate(translations, locale(), key, replacements);
}
/** A number for the locale — `Intl.NumberFormat`, with its options. */
export function formatNumber(locale, value, options) {
    return new Intl.NumberFormat(locale, options).format(value);
}
/**
 * A date (a `Date`, an ISO string such as a `DateTime` from the extension
 * API, or epoch milliseconds) for the locale — `Intl.DateTimeFormat`, with its
 * options. Pass `timeZone` (e.g. the business's `timezone`) to show wall-clock
 * time where the session happens rather than where the viewer is.
 */
export function formatDate(locale, value, options) {
    const date = value instanceof Date ? value : new Date(value);
    return new Intl.DateTimeFormat(locale, options).format(date);
}
/**
 * An amount of money for the locale: `amount` in the currency's major unit
 * (`12.5` → `$12.50`), `currency` an ISO 4217 code (`CAD`, `EUR`).
 */
export function formatCurrency(locale, amount, currency) {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}
