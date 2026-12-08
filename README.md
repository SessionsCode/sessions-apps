# `@sessions/apps`

Everything you need to build a Sessions app, as one development dependency:

- **The extension API** — `extension(target, render)`, the per-target `Api`
  types, and the `sessions-*` elements (plus an `html` helper) for extensions
  written against the DOM.
- **`@sessions/apps/preact`** and **`@sessions/apps/react`** — the same, as
  typed components (`<Button>`, `<Stack>`, …) and hooks (`useApi`,
  `useQuery`, `useLocale`). `preact`, `react` and `react-dom` are optional
  peer dependencies; install the one you use.
- **The `sessions` command** — `login`, `types`, `build`, `push`,
  `publish`.

```bash
pnpm add -D @sessions/apps@npm:@sessions.code/apps preact
npx sessions login
```

```tsx
// extensions/session-note/public.tsx — one module per target
import {extension, useQuery, Text} from '@sessions/apps/preact';

export default extension('public.session.detail-list.row', () => <Note />);

function Note() {
  const {session} = useQuery<{session: {note: string | null}}>();
  return session.note ? <Text>{session.note}</Text> : null;
}
```

Targets are DNS-style names — `business.session.details.block`,
`public.session.detail-list.row` — and naming one in `extension()` types `api`
for it: `api.mutate` exists only on `business.*` targets.

Docs: <https://go.sessions.website/build/apps>. Building with an AI agent?
Point it at the apps guide, <https://go.sessions.website/build/apps/llms.txt>
— the whole platform (config files, targets, components, live queries,
mutations, metadata rules, localization, the CLI) in one Markdown file.

> This repository is generated from Sessions' source on every release, so
> pull requests can't be merged here; issues are welcome.

## The `sessions` command

- **GraphQL documents.** A module imports a mutation from its own file —
  `import saveNote from './SaveNoteMutation.graphql'` — and passes it to
  `api.mutate(saveNote, {variables})`. The build validates every document
  against the extension API (errors point at `file:line:column`), and refuses
  a mutation that ends up in a read-only (`public.*`) target's bundle. The
  extension API schema ships with the package, in
  `schema/extensions.graphql`.
- **Types.** `sessions types` (also the first step of `build` and `push`)
  writes a `*.graphql.d.ts` beside every `.graphql` file in an extension —
  mutations and the live query named by `query` in `sessions.extension.json`:
  `<Name>Query|MutationData`, `…Variables`, and a default export typed as a
  `GraphQLDocument<Data, Variables>`, so `api.mutate` checks variables and
  types `result.data`, and `useQuery<SessionNoteQueryData>()` needs no
  hand-written interface. The files are generated: git-ignore
  `*.graphql.d.ts`.
- **Translations.** `translations/<locale>.json` in an extension (`en.json`,
  `fr.json`, …) go up with every push, validated (strings or nested objects,
  256 KB in all), for `api.localization.translate(key)`.
- **Icon.** `"icon": "./icon.png"` in `sessions.app.json` (PNG, JPEG or WebP,
  up to 5 MB, square) is uploaded on push when it changed since the last
  upload from this project (a hash in `.sessions/state.json`).
- **CI.** Set `SESSIONS_ACCESS_TOKEN` to a developer token instead of running
  `sessions login`.

## Installing

Every release is published to npm as
[`@sessions.code/apps`](https://www.npmjs.com/package/@sessions.code/apps),
with provenance, and to JSR as
[`@sessions/apps`](https://jsr.io/@sessions/apps). Code imports it as
`@sessions/apps` everywhere, so install it from npm under that name:

```bash
pnpm add -D @sessions/apps@npm:@sessions.code/apps
# npm install -D @sessions/apps@npm:@sessions.code/apps
# yarn add -D @sessions/apps@npm:@sessions.code/apps
# bun add -d @sessions/apps@npm:@sessions.code/apps
```

From JSR, for Deno:

```bash
deno add jsr:@sessions/apps
```

Use npm everywhere else: through JSR's npm compatibility layer the package
comes without its type declarations. JSR doesn't let a package add to the
global types, so from JSR the elements' tags aren't in
`HTMLElementTagNameMap` (from npm they are): type a lookup by hand, as in
`document.querySelector<Elements['sessions-button']>('sessions-button')` with
`import type {Elements} from '@sessions/apps/elements'`. The React
bindings from JSR need React 19.

JSR has no command-line tools, so use npm for the `sessions` command. From
npm, ESM CDNs serve the modules too, for a quick try in a browser: for example
`https://esm.sh/@sessions.code/apps@0.1.1/elements`,
`https://cdn.jsdelivr.net/npm/@sessions.code/apps@0.1.1/+esm` or
`https://unpkg.com/@sessions.code/apps@0.1.1/build/package/index.js`.

Each release is also a tag in this repository, `v<version>`, whose commit
holds exactly the published package, and `main` is always the newest release.
Installing from git works without a registry:

```bash
pnpm add -D @sessions/apps@github:SessionsCode/sessions-apps#v0.1.1
```

What changed in each version is on the repository's
[releases page](https://github.com/SessionsCode/sessions-apps/releases).

pnpm 10+ and recent npm ask before running dependencies' install scripts;
`esbuild`'s is optional (the CLI works without it), so ignoring it is fine.

## License

Apache License 2.0: see [LICENSE](LICENSE) and [NOTICE](NOTICE). The license
covers this code, not the Sessions name or marks, and publishing an app to
Sessions is subject to the [Sessions terms](https://go.sessions.website/terms).
