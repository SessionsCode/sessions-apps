/** Where an extension keeps its strings, relative to its directory. */
export declare const TRANSLATIONS_DIRECTORY = "translations";
/** The most the server stores for one version, all locales together. */
export declare const MAX_TRANSLATIONS_BYTES: number;
export type TranslationStrings = {
    readonly [key: string]: string | TranslationStrings;
};
export interface ExtensionTranslation {
    readonly locale: string;
    readonly strings: TranslationStrings;
}
/**
 * Reads and validates every `translations/<locale>.json` in an extension:
 * the filename is the locale (`en.json`, `fr-CA.json`). No directory means no
 * translations. Sorted by locale so a push is deterministic.
 */
export declare function readExtensionTranslations(extensionRoot: string): Promise<ExtensionTranslation[]>;
