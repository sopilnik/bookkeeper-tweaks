# Architecture

## Where a new piece goes
- A new feature: a folder `src/features/<name>/` whose `index.ts` exports `activate<Name>`. It decides from the path
  which pages it works on, does nothing when switched off, and returns the function that removes everything it added.
  Its switch goes into `Settings` and `DEFAULT_SETTINGS` (`src/settings/schema.ts`), `normalizeSettings`
  (`src/settings/normalize.ts`) and the settings form (`src/settings-page/settings.html`, `form.ts`). It is called from
  the entry of the pages it works on, and its CSS is imported by that entry's stylesheet.
- A page of the new app (`go.xero.com/app/*`, routed on the client): `src/entries/app.ts`, which deactivates every
  feature and activates them again on each route change. A classic page (a full load on every change):
  `src/entries/classic.ts`, plus its address in the matching content script of `manifest.json`.
- Code more than one feature uses: `src/shared/`.
- Code that has to run in the page's own world: an entry of its own with `"world": "MAIN"` in `manifest.json`, as
  `src/entries/recode-page.ts` is. It talks to the isolated half only through document events that carry a plain
  string (`src/features/recode-sort/messages.ts`).
- A new file of the package: an entry in `BUNDLE_OPTIONS` or `STATIC_FILES` of `scripts/build.ts`, and in the file
  list of `tests/unit/zip.test.ts`.

## Shape
A Manifest V3 extension with three content scripts and a settings page, and no background worker. `pnpm build` bundles
each entry with esbuild into a classic script in `dist/` and copies the manifest, the settings page and the icons.
`pnpm zip` packs a fresh build for the store, with the manifest's `key` removed.

## Module graph
<!-- generated: depcruise --no-config --ts-config tsconfig.json --include-only '^(src|scripts)/' --output-type text src scripts -->
```text
scripts/zip.ts → scripts/build.ts
src/entries/app.ts → src/features/approve-default/index.ts
src/entries/app.ts → src/features/approve-default/route.ts
src/entries/app.ts → src/features/direct-print/index.ts
src/entries/app.ts → src/features/top-pager/index.ts
src/entries/app.ts → src/settings/storage.ts
src/entries/app.ts → src/shared/active.ts
src/entries/app.ts → src/shared/route.ts
src/features/approve-default/index.ts → src/shared/notice.ts
src/features/approve-default/index.ts → src/features/approve-default/click.ts
src/features/approve-default/index.ts → src/features/approve-default/decide.ts
src/features/approve-default/index.ts → src/features/approve-default/relabel.ts
src/features/approve-default/index.ts → src/features/approve-default/selectors.ts
src/features/approve-default/click.ts → src/shared/hidden-picker.ts
src/features/approve-default/click.ts → src/features/approve-default/decide.ts
src/features/approve-default/click.ts → src/features/approve-default/selectors.ts
src/shared/hidden-picker.ts → src/shared/wait-for-element.ts
src/features/approve-default/decide.ts → src/settings/normalize.ts
src/features/approve-default/decide.ts → src/features/approve-default/actions.ts
src/settings/normalize.ts → src/settings/schema.ts
src/features/approve-default/relabel.ts → src/features/approve-default/decide.ts
src/features/approve-default/relabel.ts → src/features/approve-default/selectors.ts
src/features/direct-print/index.ts → src/shared/keeper.ts
src/features/direct-print/index.ts → src/shared/notice.ts
src/features/direct-print/index.ts → src/features/direct-print/control.ts
src/features/direct-print/index.ts → src/features/direct-print/frame.ts
src/features/direct-print/index.ts → src/features/direct-print/pdf.ts
src/features/direct-print/index.ts → src/features/direct-print/place.ts
src/features/direct-print/index.ts → src/features/direct-print/request.ts
src/features/direct-print/index.ts → src/features/direct-print/token.ts
src/features/direct-print/index.ts → src/features/direct-print/view.ts
src/features/top-pager/index.ts → src/features/top-pager/bills.ts
src/features/top-pager/index.ts → src/features/top-pager/classic.ts
src/features/top-pager/index.ts → src/features/top-pager/keeper.ts
src/features/top-pager/index.ts → src/features/top-pager/recode.ts
src/features/top-pager/index.ts → src/features/top-pager/route.ts
src/features/top-pager/bills.ts → src/features/top-pager/dom.ts
src/features/top-pager/bills.ts → src/features/top-pager/state.ts
src/features/top-pager/dom.ts → src/shared/hidden-picker.ts
src/features/top-pager/classic.ts → src/features/top-pager/dom.ts
src/features/top-pager/classic.ts → src/features/top-pager/state.ts
src/features/top-pager/keeper.ts → src/features/top-pager/bar.ts
src/features/top-pager/keeper.ts → src/features/top-pager/state.ts
src/features/top-pager/bar.ts → src/features/top-pager/state.ts
src/features/top-pager/recode.ts → src/features/top-pager/dom.ts
src/features/top-pager/recode.ts → src/features/top-pager/state.ts
src/settings/storage.ts → src/settings/normalize.ts
src/entries/classic.ts → src/features/recode-sort/index.ts
src/entries/classic.ts → src/features/top-pager/index.ts
src/entries/classic.ts → src/settings/storage.ts
src/entries/classic.ts → src/shared/active.ts
src/features/recode-sort/index.ts → src/shared/keeper.ts
src/features/recode-sort/index.ts → src/features/recode-sort/bridge.ts
src/features/recode-sort/index.ts → src/features/recode-sort/control.ts
src/features/recode-sort/index.ts → src/features/recode-sort/place.ts
src/features/recode-sort/index.ts → src/features/recode-sort/route.ts
src/features/recode-sort/index.ts → src/features/recode-sort/state.ts
src/features/recode-sort/bridge.ts → src/features/recode-sort/messages.ts
src/features/recode-sort/control.ts → src/features/recode-sort/messages.ts
src/features/recode-sort/control.ts → src/features/recode-sort/state.ts
src/entries/recode-page.ts → src/features/recode-sort/messages.ts
src/entries/recode-page.ts → src/features/recode-sort/store.ts
src/features/recode-sort/store.ts → src/features/recode-sort/compare.ts
src/settings-page/form.ts → src/settings/normalize.ts
src/settings-page/settings.ts → src/settings/storage.ts
src/settings-page/settings.ts → src/settings-page/form.ts
```

## Invariants
- Settings are read only through `loadSettings`, which turns whatever storage holds into complete `Settings`, field by
  field, with the default for anything missing or of the wrong type.
- A feature that cannot find the part of Xero's page it needs stays inactive, and the page works as it does without
  the extension.
- The Xero session token is read from the page at the click, sent in one request to a fixed absolute address with
  redirects refused, and never stored.
- The page-world script holds no settings and adds nothing to the page; it acts only on an event whose detail is one of
  the two sort directions.
- The manifest's `key` fixes the extension's id for development and tests; the store package never carries it.

## Security
- Trust boundaries: Xero's pages are input — their elements, the session in `sessionStorage`, the Ext JS store and the
  document events any script of the page can send. What the code relies on is checked before use: the session
  (`accessTokenOf`), the PDF answer (`fetchPdf`) and an event's detail (`directionOf`). The extension's own storage
  holds the settings under one key of `chrome.storage.local`.
- Roles and access matrix: none. The one permission is `storage`, and the content scripts match go.xero.com only.
- Public entry points: none on the network. The content scripts on their pages, the settings page (from the toolbar
  icon, and as the options page in a tab of its own: `options_ui` in `manifest.json`), and the recode-sort events on
  the Find and recode page.
- Classes of data: the user's settings, kept in the browser; the Xero session token, held only while one request runs;
  the invoice PDF, kept as a blob address for a minute after printing. Nothing goes anywhere but go.xero.com.
- Secrets: none. CI uses only its read-only token; the store account stays with the owner. The manifest's `key` is the
  public half of the key pair, allowed in `.gitleaks.toml`.
