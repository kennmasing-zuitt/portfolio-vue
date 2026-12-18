# docs/migration

Reference baseline for porting https://kenneth.masings.com to Vue (PVUE-2). Documentation and evidence only.
The live site is the authority; the `portfolio-revamp` source at `632236d` was byte-identical to it when captured.

| File | Content |
| --- | --- |
| `reference-snapshot.md` / `.json` | Source commit, live-vs-source result for all 54 files, screenshot manifest, tool versions |
| `content-inventory.md` | Sections, copy, 6 project cards in order, navigation, links, contact, résumé, hidden states per breakpoint |
| `assets-inventory.md` | CSS tokens, fonts, 31 SVG icons, 5 MP4 + poster pairs, other media, metadata, live vs source |
| `assets-carryover.md` | Where tokens, CSS, fonts and the 49 static files live now (PVUE-4), hash checks, what was not copied, Hollow Hall inventory |
| `behavior-checklist.md` | Mobile dialog, scroll highlighting, footer CTA, reduced motion, hash navigation, external links |
| `screenshots/` | Real renders of the live site (1440 and 390 full page, menu open, rail, footer CTA, reduced motion) and `manifest.json` |
| `visual-parity.md` | Live vs build at 390, 1024, 1280 and 1600 (PVUE-14): pixels, fonts, spacing, colors, media, navigation, cards, footer, short and menu-open views, differences for Kenneth, re-run commands. Evidence in `screenshots/pvue-14/` |
| `quality-proof.md` | Production-build quality proof (PVUE-15): install/lint/format/test/build logs, links and media, metadata vs live, keyboard, dialog, headings, alts, reduced motion, page errors, scope. Evidence in `screenshots/pvue-15/` |
| `docs/handoff/content-and-assets.md`, `docs/handoff/publishing.md`, `docs/handoff/evidence.md` | Handoff (PVUE-16): where content, résumé, media and tokens are maintained; base path, hosting, cutover and rollback checklists (nothing enabled); index of the parity and quality evidence |
| `capture/` | `capture.mjs`, `compare.mjs` and their raw output: `probe-results.json`, `live-vs-source.json` |

## Re-capturing

The scripts need Node 22 (built-in `fetch` and `WebSocket`), a Chrome or `chrome-headless-shell` binary
(`CHROME_BIN`, or `~/.cache/ms-playwright/chromium_headless_shell-*`), network access to the live site, and a local
read-only clone of `portfolio-revamp` for the comparison. Run from the repository root:

    node docs/migration/capture/compare.mjs --source ../portfolio-vue-source
    node docs/migration/capture/capture.mjs

`compare.mjs` exits 1 if any live file differs from source `main`. `capture.mjs` overwrites `screenshots/*.png`,
`screenshots/manifest.json` and `capture/probe-results.json`; two runs agree except a few bytes in the desktop
screenshots and the timing field `currentSrc` (autoplaying video). The Markdown files were written from one such
capture (2026-12-18); regenerate or edit them when the live site changes, and record the date.

The scripts are provenance for this evidence. They are not part of the app, are not in `package.json`, and CI does
not run them.
