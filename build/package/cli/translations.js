// @ts-self-types="./translations.d.ts"
/**
 * An extension's `translations/<locale>.json` files: the strings
 * `api.localization.translate(key)` looks up, pushed with every version.
 *
 * Values are strings or nested objects; a plural is an object keyed by
 * `Intl.PluralRules` categories (`one`, `other`, …) and picked by a `count`
 * replacement; placeholders are `{{name}}`.
 */
import { readFile, readdir } from 'node:fs/promises';
import * as path from 'node:path';
import { PrintableError } from './ui.js';
/** Where an extension keeps its strings, relative to its directory. */
export const TRANSLATIONS_DIRECTORY = 'translations';
/** The most the server stores for one version, all locales together. */
export const MAX_TRANSLATIONS_BYTES = 256 * 1024;
/** BCP 47-ish: a language, then optional script / region / variant subtags. */
const LOCALE_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
function validateStrings(value, file, keyPath = []) {
    if (typeof value !== 'object' || value == null || Array.isArray(value)) {
        throw new PrintableError(keyPath.length === 0
            ? `${file} must hold a JSON object of strings.`
            : `${file}: "${keyPath.join('.')}" must be a string or an object of strings.`);
    }
    for (const [key, child] of Object.entries(value)) {
        if (typeof child === 'string')
            continue;
        validateStrings(child, file, [...keyPath, key]);
    }
}
/**
 * Reads and validates every `translations/<locale>.json` in an extension:
 * the filename is the locale (`en.json`, `fr-CA.json`). No directory means no
 * translations. Sorted by locale so a push is deterministic.
 */
export async function readExtensionTranslations(extensionRoot) {
    const directory = path.join(extensionRoot, TRANSLATIONS_DIRECTORY);
    let files;
    try {
        files = await readdir(directory);
    }
    catch {
        return [];
    }
    const translations = [];
    let bytes = 0;
    for (const name of files.filter((file) => file.endsWith('.json')).sort()) {
        const file = path.join(directory, name);
        const label = path.relative(process.cwd(), file) || file;
        const locale = name.slice(0, -'.json'.length);
        if (!LOCALE_PATTERN.test(locale)) {
            throw new PrintableError(`${label}: "${locale}" is not a locale. Name each file after one, like en.json, fr.json or fr-CA.json.`);
        }
        const source = await readFile(file, 'utf8');
        bytes += Buffer.byteLength(source);
        let strings;
        try {
            strings = JSON.parse(source);
        }
        catch (error) {
            throw new PrintableError(`${label} is not valid JSON: ${error.message}`);
        }
        validateStrings(strings, label);
        translations.push({ locale, strings });
    }
    if (bytes > MAX_TRANSLATIONS_BYTES) {
        throw new PrintableError(`${path.relative(process.cwd(), directory) || directory}: translations add up to ${Math.ceil(bytes / 1024)} KB; the limit is ${MAX_TRANSLATIONS_BYTES / 1024} KB.`);
    }
    return translations;
}
