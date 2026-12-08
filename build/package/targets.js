// @ts-self-types="./targets.d.ts"
/**
 * Where in the Sessions UI an extension can render. A target name is
 * DNS-style: dot-separated, kebab-case labels, most general first —
 * `<surface>.<resource>.<place>.<slot>`.
 *
 * - The **surface** says who is looking: `business` (the staff-facing admin)
 *   or `public` (buyers, on the business's public page and in its embeds).
 * - The **resource** is the record the target is about, which the extension
 *   receives as its subject (`session`).
 * - The **place** says where that resource appears on the surface (`details`,
 *   `detail-list`).
 * - The **slot** says what kind of space the extension gets: a `block` is a
 *   card of its own, headed by the extension and its app; a `row` is one or
 *   more rows inside a list the host already draws, with no chrome at all.
 *
 * Mirrors the `UIExtensionTarget` scalar of the Sessions GraphQL schemas and
 * the names an extension declares in `sessions.extension.json`.
 */
export const UI_EXTENSION_TARGETS = [
    /**
     * A block at the foot of the staff session page — and of the activity
     * overview for a single-date activity, which stands in for its one session.
     * Subject: the `Session`. Viewer: always a member of the business's
     * staff. `api.mutate` is available.
     */
    'business.session.details.block',
    /**
     * Rows in the buyer-facing session detail sheet's list of facts (price,
     * time, location, …), after the location row — on the business's public
     * page and in the `<sessions-schedule>` / `<sessions-sheet>` embeds on its
     * own website. Render `<sessions-detail-row>`s (or nothing). No card, no heading.
     * Subject: the `Session`. Viewer: anyone, possibly anonymous.
     * Read-only.
     */
    'public.session.detail-list.row',
];
export function isUIExtensionTarget(value) {
    return UI_EXTENSION_TARGETS.includes(value);
}
/** The surface a target renders on — the first label of its name. */
export function targetSurface(target) {
    return target.startsWith('business.') ? 'business' : 'public';
}
/**
 * The slot a target renders into: a `block` gets a card of its own; a `row`
 * renders straight into a list the host draws.
 */
export function targetSlot(target) {
    return target.endsWith('.row') ? 'row' : 'block';
}
/**
 * The target-name grammar: two or more dot-separated labels, each lowercase
 * letters, digits and single hyphens. A syntactically valid name can still be
 * unknown — check {@link isUIExtensionTarget} for that.
 */
export const TARGET_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;
