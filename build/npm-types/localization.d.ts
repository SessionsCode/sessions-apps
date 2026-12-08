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
/** One translation file's contents: strings, or nested objects of the same. */
export interface TranslationDictionary {
    readonly [key: string]: TranslationValue;
}
export type TranslationValue = string | TranslationDictionary;
/** Every locale's strings, keyed by BCP 47 tag: `{en: {...}, fr: {...}}`. */
export type Translations = Readonly<Record<string, TranslationDictionary>>;
/** Values for a string's `{{name}}` placeholders; `count` also picks a plural. */
export type TranslationReplacements = Readonly<Record<string, string | number>>;
/** The locale every extension falls back to last. */
export declare const FALLBACK_LOCALE = "en";
/**
 * The locales to look a key up in, most specific first: `fr-CA` → `fr-CA`,
 * `fr`, `en`. Matching ignores case, so `fr-ca` finds `fr-CA` strings.
 */
export declare function translationLocales(translations: Translations | null | undefined, locale: string): string[];
/** Fill a string's `{{name}}` placeholders. */
export declare function interpolate(template: string, replacements: TranslationReplacements | undefined, locale: string): string;
/**
 * Resolve `key` for `locale`: the first locale in the fallback chain that
 * holds a usable string (a string, or a plural with a `count` to select by),
 * with its placeholders filled. The key itself when none does.
 */
export declare function translate(translations: Translations | null | undefined, locale: string, key: string, replacements?: TranslationReplacements): string;
/** `translate`, bound to one set of translations and a locale getter. */
export declare function createTranslate(translations: Translations | null | undefined, locale: () => string): (key: string, replacements?: TranslationReplacements) => string;
/** A number for the locale — `Intl.NumberFormat`, with its options. */
export declare function formatNumber(locale: string, value: number | bigint, options?: Intl.NumberFormatOptions): string;
/**
 * A date (a `Date`, an ISO string such as a `DateTime` from the extension
 * API, or epoch milliseconds) for the locale — `Intl.DateTimeFormat`, with its
 * options. Pass `timeZone` (e.g. the business's `timezone`) to show wall-clock
 * time where the session happens rather than where the viewer is.
 */
export declare function formatDate(locale: string, value: Date | string | number, options?: Intl.DateTimeFormatOptions): string;
/**
 * An amount of money for the locale: `amount` in the currency's major unit
 * (`12.5` → `$12.50`), `currency` an ISO 4217 code (`CAD`, `EUR`).
 */
export declare function formatCurrency(locale: string, amount: number, currency: string): string;
