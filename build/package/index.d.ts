/**
 * `@sessions/apps` — build apps for Sessions.
 *
 * - This entry: the extension API types, `extension()`, the `sessions-*` elements
 *   and the `html` helper, for extensions written against the DOM.
 * - `@sessions/apps/preact` and `@sessions/apps/react`: the same, as
 *   components and hooks.
 * - The `sessions` command (this package's bin): sign in, build, push, publish.
 */
export type { Api, ApiSerialization, ApiVersion, BusinessSessionDetailsBlockApi, ExtensionIdentity, GraphQLDocument, GraphQLError, GraphQLOperation, LocalizationApi, MutateApi, MutateResult, MutationApi, PublicSessionDetailListRowApi, RenderExtension, RenderTarget, SandboxApi, SessionSubjectApi, StandardApi, TargetApi, TargetCapabilities, ToastOptions, TranslationDictionary, TranslationReplacements, TranslationValue, Translations, UiApi, } from './api.js';
export { API_VERSION } from './api.js';
export { extension } from './extension.js';
export { UI_EXTENSION_TARGETS, isUIExtensionTarget, targetSlot, targetSurface, type UIExtensionSlot, type UIExtensionSurface, type UIExtensionTarget, } from './targets.js';
export type { AppConfiguration, ExtensionConfiguration, ExtensionTargetConfiguration, } from './config.js';
export { APP_CONFIGURATION_FILE, EXTENSION_CONFIGURATION_FILE, } from './config.js';
export * from './elements.js';
