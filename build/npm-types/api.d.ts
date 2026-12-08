import type { ReadonlySignal } from '@preact/signals-core';
import type { ThreadSignalSerialization } from '@quilted/threads/signals';
import type { RemoteConnection } from '@remote-dom/core';
import type { RemoteRootElement } from '@remote-dom/core/elements';
import type { TranslationReplacements, Translations } from './localization.ts';
import type { UIExtensionTarget } from './targets.ts';
export type { TranslationDictionary, TranslationReplacements, TranslationValue, Translations, } from './localization.ts';
/** The extension API version this package speaks. */
export type ApiVersion = '2026-09';
export declare const API_VERSION: ApiVersion;
/**
 * What a `.graphql` import is: `import savePlaylist from
 * './SavePlaylistMutation.graphql'`. The `sessions` CLI builds it from the
 * file (validated against the extension API) and generates the
 * `*.graphql.d.ts` beside it that fills in `Data` and `Variables`.
 */
export interface GraphQLDocument<Data = unknown, Variables = unknown> {
    /** The document text. */
    readonly source: string;
    /** The operation's name, e.g. `SavePlaylist`. */
    readonly name?: string;
    /** Type-only: never set at runtime. Carries the operation's result type. */
    readonly __data?: Data;
    /** Type-only: never set at runtime. Carries the operation's variables. */
    readonly __variables?: Variables;
}
/**
 * A GraphQL operation: a document string, or a {@link GraphQLDocument} (what
 * a `.graphql` import produces), which types the result and variables.
 */
export type GraphQLOperation<Data = unknown, Variables = unknown> = string | GraphQLDocument<Data, Variables>;
export interface GraphQLError {
    readonly message: string;
    readonly path?: readonly (string | number)[];
}
export interface MutateResult<Data = unknown> {
    readonly data: Data | null;
    readonly errors?: readonly GraphQLError[];
}
/**
 * Runs a GraphQL mutation against the extension API, as the current viewer
 * and attributed to the running extension — the extension never handles a
 * credential. After the mutation settles, the host re-runs the live query
 * and resolves once it has, so `api.query` already reflects the write when
 * the promise resolves.
 */
export interface MutateApi {
    <Data = unknown, Variables = Record<string, unknown>>(operation: GraphQLOperation<Data, Variables>, options?: {
        readonly variables?: Variables;
    }): Promise<MutateResult<Data>>;
}
export interface ToastOptions {
    /** `critical` for a failure the person should act on. */
    readonly tone?: 'critical';
}
/** UI the host presents on the extension's behalf, in its own style. */
export interface UiApi {
    /** Shows a toast on the host page. */
    toast(message: string, options?: ToastOptions): void;
}
export interface LocalizationApi {
    /**
     * The viewer's BCP 47 locale (`en`, `fr-CA`), as a signal: it changes when
     * the viewer switches language without reloading. Read `.value`, or
     * `.subscribe` to re-render.
     */
    readonly locale: ReadonlySignal<string>;
    /**
     * One of the extension's own strings (its `translations/<locale>.json`),
     * for the current locale. `key` is a dot path (`playlist.connected`);
     * `{{name}}` placeholders are filled from `replacements`, and a plural
     * (an object keyed `one` / `other` / …) is chosen by `replacements.count`
     * with `Intl.PluralRules`. Falls back from the exact locale to its language,
     * then to `en`, then to the key itself. Reads `locale`, so a signal-aware
     * render (`useTranslate()` in Preact or React) re-renders when it changes.
     */
    translate(key: string, replacements?: TranslationReplacements): string;
    /** A number in the current locale (`Intl.NumberFormat` and its options). */
    formatNumber(value: number | bigint, options?: Intl.NumberFormatOptions): string;
    /**
     * A date in the current locale (`Intl.DateTimeFormat` and its options). Takes
     * a `Date`, an ISO string (a `DateTime` from the extension API) or epoch
     * milliseconds; pass `timeZone` to show the business's wall-clock time.
     */
    formatDate(value: Date | string | number, options?: Intl.DateTimeFormatOptions): string;
    /**
     * Money in the current locale: `amount` in the currency's major unit
     * (`12.5`), `currency` an ISO 4217 code (`CAD`).
     */
    formatCurrency(amount: number, currency: string): string;
}
export interface ExtensionIdentity {
    readonly id: string;
    readonly handle: string;
    readonly name: string;
}
/**
 * What every target's API has: where you are, who you are, the viewer's
 * locale and the extension's translations, the live query, and host UI.
 */
export interface StandardApi<Target extends UIExtensionTarget, Query> {
    readonly version: ApiVersion;
    /** The target this instance is rendering into. */
    readonly target: Target;
    readonly app: ExtensionIdentity;
    readonly extension: ExtensionIdentity;
    readonly localization: LocalizationApi;
    /**
     * The target's live query — the GraphQL query you ship with the target,
     * which Sessions stores, runs for you, and re-runs as the data changes
     * (after every `mutate`, and whenever the host page refreshes its own data).
     * `{}` for a target that declares no query.
     */
    readonly query: ReadonlySignal<Query>;
    readonly ui: UiApi;
}
/** A target rendering beside one session. */
export interface SessionSubjectApi {
    /**
     * The session this block renders beside. Its `id` is a `Session`
     * global id — the `session` root of the extension API resolves to it.
     */
    readonly session: {
        readonly id: string;
    };
}
/** A target whose viewer is staff, so the extension may write. */
export interface MutationApi {
    readonly mutate: MutateApi;
}
/**
 * What each target adds to the {@link StandardApi}, by target name. A
 * staff-facing target can write (`mutate`); a buyer-facing one cannot.
 */
export interface TargetCapabilities {
    'business.session.details.block': SessionSubjectApi & MutationApi;
    'public.session.detail-list.row': SessionSubjectApi;
}
/**
 * The API a target's module receives: the standard API plus the target's
 * capabilities. With one target it is exactly that target's API; with the
 * default (every target) it is a union you narrow on `api.target`.
 */
export type Api<Target extends UIExtensionTarget = UIExtensionTarget, Query = Record<string, unknown>> = Target extends UIExtensionTarget ? StandardApi<Target, Query> & TargetCapabilities[Target] : never;
/**
 * The API of `business.session.details.block`: the standard API, the session
 * it renders beside, and `mutate` (the viewer is always staff).
 */
export type BusinessSessionDetailsBlockApi<Query = Record<string, unknown>> = Api<'business.session.details.block', Query>;
/**
 * The API of `public.session.detail-list.row`: the standard API and the session
 * it renders beside. No `mutate` — the viewer may be an anonymous buyer.
 */
export type PublicSessionDetailListRowApi<Query = Record<string, unknown>> = Api<'public.session.detail-list.row', Query>;
/**
 * One target's API, spelled without the conditional so TypeScript can infer
 * `Query` from an annotated parameter. Prefer {@link Api} in your own code.
 */
export type TargetApi<Target extends UIExtensionTarget, Query> = StandardApi<Target, Query> & TargetCapabilities[Target];
/**
 * A UI extension module's default export: called once, with the root element
 * to render into and the target's {@link Api}. It may be async.
 */
export interface RenderExtension<Target extends UIExtensionTarget = UIExtensionTarget, Query = Record<string, unknown>> {
    (root: RemoteRootElement, api: Api<Target, Query>): void | Promise<void>;
}
/** A single target's render function, as `extension(target, render)` takes it. */
export interface RenderTarget<Target extends UIExtensionTarget, Query> {
    (root: RemoteRootElement, api: TargetApi<Target, Query>): void | Promise<void>;
}
/**
 * The wire form of an {@link Api}: what the host serializes into the sandbox.
 * Signals travel as thread-signal serializations the sandbox hydrates; the
 * extension's translations travel as data, and the sandbox builds
 * `translate` and the formatters from them and the locale signal; target
 * capabilities (`session`, `mutate`) are present exactly when the target has
 * them.
 */
export interface ApiSerialization {
    readonly version: ApiVersion;
    readonly target: UIExtensionTarget;
    readonly app: ExtensionIdentity;
    readonly extension: ExtensionIdentity;
    readonly localization: {
        readonly locale: ThreadSignalSerialization<string>;
        /** Every locale's strings the extension shipped, or null for none. */
        readonly translations?: Translations | null;
    };
    readonly query: ThreadSignalSerialization<unknown>;
    readonly ui: UiApi;
    readonly session?: {
        readonly id: string;
    };
    readonly mutate?: MutateApi;
}
/**
 * The sandbox worker's contract with the host: load a target's module by URL,
 * then render it into a remote connection.
 */
export interface SandboxApi {
    load(scriptUrl: string): Promise<void>;
    render(connection: RemoteConnection, api: ApiSerialization): Promise<void>;
}
