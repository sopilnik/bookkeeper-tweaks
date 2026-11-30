# Bookkeeper Tweaks

A free, open-source Chrome extension (Manifest V3) that adds four small fixes to the Xero pages bookkeepers use every
day. Everything runs in your browser. Install it from the
[Chrome Web Store](https://chromewebstore.google.com/detail/bookkeeper-tweaks/jijbhlkgepmofkijomjnleghfhdeidgp).

Not affiliated with or endorsed by Xero Limited.

## Features

1. **Approve default.** The Approve button on an invoice does the action you choose instead of Xero's default,
   "Approve & email". After installation the button does "Approve"; the settings offer all six actions.
2. **Direct print.** On an approved invoice, a Print button next to "Print PDF" opens Chrome's print dialog with the
   invoice. There is no PDF to download first.
3. **Top pager.** Long lists get page navigation at the top as well as at the bottom: the invoice list, the Bills list
   and the Find and recode results.
4. **Recode sort.** A button above the Find and recode results sorts the rows on the current page by description, A to
   Z or Z to A.

Each feature can be switched on or off in the settings, which open from the extension's icon in the Chrome toolbar.
All four are on after installation.

## Your data

- Nothing is sent to us or to any third party. The extension contains no analytics, telemetry or remote code.
- Your Xero sign-in is used only for printing. Direct print reads the session token that Xero keeps in the page and
  sends it to Xero in the same request that Xero's own "Print PDF" makes. The token is never stored and is sent nowhere
  else.
- Changes in Xero come only from your own clicks. The extension never acts in Xero by itself.
- One permission, `storage`, keeps your settings in your browser. The scripts run only on go.xero.com. Recode sort
  runs one small script inside Xero's own page, because the table it sorts exists only there. That script holds no
  settings and adds nothing to the page.
- When Xero changes a page and a feature can no longer find what it needs, that feature stays inactive and the page
  works as it does without the extension. Please
  [open an issue](https://github.com/sopilnik/bookkeeper-tweaks/issues) when that happens.

The [privacy policy](PRIVACY.md) explains what the extension handles and why.

## Build and test

Needs Node 26.13.1 (pinned in `.nvmrc`), pnpm 12 and the zip and unzip commands.

```sh
pnpm install
pnpm build        # the unpacked extension in dist/
pnpm lint
pnpm typecheck
pnpm test         # unit tests (Vitest)
pnpm test:e2e     # the built extension in headless Chromium (Playwright)
pnpm zip          # the store package in release/, without the development key
```

To try it, open `chrome://extensions`, switch on Developer mode, choose "Load unpacked" and pick `dist/`.

The end-to-end tests never reach the network and need no port: every request to go.xero.com is answered from
`tests/fixtures/`, and every other request is aborted. They need Playwright's Chromium once:
`pnpm exec playwright install --no-shell chromium`.

## Measuring

No feature has a hot path: each acts on a click or a page load, so there are no benchmarks. What can grow unnoticed is
the size of the scripts each Xero page loads, listed with the rest of the store package, and the time the unit tests
take:

```sh
pnpm zip
unzip -l "release/bookkeeper-tweaks-$(node -p "require('./manifest.json').version").zip"   # each file with its size
pnpm test   # Vitest prints the number of tests and how long they took
```

Coverage is not measured yet ([decision 0002](docs/decisions/0002-no-coverage-gate.md)).

## Publishing

CI only checks; the store package is built and uploaded by hand.

1. Raise `version` in `manifest.json`. The store takes only a version above the published one.
2. `pnpm zip` builds `release/bookkeeper-tweaks-<version>.zip` from a fresh build, without the manifest's development
   `key`: the store gives the item its own id.
3. In the Chrome Web Store Developer Dashboard, upload the zip as the item's new package and submit it for review. The
   new version is published when the review passes.

### When something goes wrong

- **Is the new version live?** The store page shows the published version in its details. Chrome picks an update up
  within a few hours; `chrome://extensions` shows the installed version, and with Developer mode on its Update button
  checks at once.
- **Rolling back.** "Roll back to previous version" on the item's Package page in the dashboard publishes the
  previous version again under a new, higher version number, with a reason and no review; it is live in the store
  within a minute, and users get it with their next update. It only ever goes one version back, and a second rollback
  returns to the broken one. When the last good version is older, build its commit with a version above the broken
  one, upload it and submit it for review.
- **Where errors show.** Only in the browser where they happen, because the extension reports nothing. The content
  scripts' errors show in the DevTools console of the Xero tab (at the Verbose level, the line "Bookkeeper Tweaks:
  active" shows that the scripts ran). The settings page's show in its own DevTools (Inspect on the popup, or
  DevTools in the options tab) and, for a copy loaded unpacked, under Errors on `chrome://extensions`. Problems reach
  the project as GitHub issues, where the store's support link points, and as store reviews.

## License

[MIT](LICENSE)
