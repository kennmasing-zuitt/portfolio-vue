# Visual parity: live site vs Vue build (PVUE-14)

Result: at 390, 1024, 1280 and 1600 CSS pixels the Vue build renders **pixel-identical** to https://kenneth.masings.com
in every section (0 changed pixels in 47 clips, with the diff proven able to detect a 1px shift). All 9,528 compared
values (element geometry, fonts, colors, spacing, media, navigation, cards, footer, metadata, content) agree except one
structural item, listed below for Kenneth. No conversion regression was found, so no app code (`src/**` other than the
new test, CSS, copy, tokens or `public/`) changed. Nothing is deployed.

Evidence folder: `docs/migration/screenshots/pvue-14/` (manifest with sha256 and bytes: `screenshots/pvue-14/manifest.json`).

## Reference

- Live: https://kenneth.masings.com, fetched with GET only on 2026-12-18 (UTC, evidence run at 16:28).
- `node docs/migration/capture/compare.mjs --source ../portfolio-vue-source` before the run: 54/54 files identical,
  live == source `632236d`, so the live URL was captured directly (the loopback source server was not needed).
  Source and reference clones: `git status --porcelain` empty in both before and after.
- Build: production build served by `vite preview` (`npm run verify -- up`), `src/**` identical to `origin/main`
  `42c0b9e` except the new `src/parity.test.js`.
- Browser: Chrome for Testing 159.0.8154.6 (headless shell), one Chrome and one profile for both sides.

## Method (same settings on both sides)

- Viewports 390x844 (mobile emulation), 1024x900, 1280x900, 1600x900; `deviceScaleFactor` 1; same fonts (loaded from
  the same Google Fonts files on both sides).
- For each width and side: load, `document.fonts.ready`, walk down the page once so lazy media loads, return to the
  top, wait for images, capture.
- `prefers-reduced-motion: reduce` is emulated for pixels and geometry so the five videos show their posters and the
  page is deterministic. A second pass without the emulation records that all five videos play on both sides when
  scrolled into view (`autoplay`: 5 of 5 on both sides at all four widths); video frames are not pixel diffed.
- Clips are cut from the full-page capture by each side's own `getBoundingClientRect` (document coordinates): top bar
  (`.hero-top`, or `.mobile-header` at 390), `#top`, `#story`, `#work`, `#how-i-work`, `#toolbelt`, `#contact`, plus the
  rail (`.rail-inner`) at 1024 and up, and the whole page.
- Pixel diff runs inside Chrome on a canvas (no PNG library, no new dependency): a pixel changed when any of R, G, B
  differs by more than 8/255. A diff image is saved only for a clip with more than 0.5% changed pixels (none were).
  Heights and widths are compared too (`heightDelta`, `widthDelta`, all 0).
- Negative controls in every width (`pixel-diff.json` `controls`): live `#top` against build `#story` changes 99%+ of
  its pixels, and live `#work` against build `#work` shifted down 1px changes about 11%, so a 0% result is meaningful.
- Value comparison walks every element of the eight roots (`.mobile-header`, `#top`, `#story`, `#work`,
  `#how-i-work`, `#toolbelt`, `#contact`, `.rail`) by structural path and compares box, display, position,
  visibility, opacity, overflow, transform (box); font family, size, weight, style, line height, letter spacing,
  transform, align, decoration (font); colors, background image, borders, radius, shadows, text stroke (color);
  padding, margin, gap and border widths (spacing).
- Stated normalizations, not hidden ones: rendered text is compared with whitespace removed (the source pretty-prints
  between elements, Vue condenses it; pixels and boxes are compared separately and agree); URLs are compared resolved
  with the page origin written as ORIGIN; `<meta charset>` is compared case-insensitively (`UTF-8` in the build,
  `utf-8` live); `video.currentSrc` is not compared (see "Notes").

## AC1: all sections at four widths

Changed pixels / compared pixels per clip. Every cell is 0 changed; sizes are identical on both sides (live and build
page heights: 390: 8889, 1024: 6990, 1280: 5863, 1600: 6060 px).

| Clip | 390 | 1024 | 1280 | 1600 |
| --- | --- | --- | --- | --- |
| top bar | 0 of 390x64 | 0 of 912x99 | 0 of 1168x99 | 0 of 1488x99 |
| `#top` | 0 of 390x772 | 0 of 1024x900 | 0 of 1280x900 | 0 of 1600x900 |
| `#story` | 0 of 390x1153 | 0 of 744x921 | 0 of 1000x785 | 0 of 1280x779 |
| `#work` | 0 of 390x3451 | 0 of 744x2163 | 0 of 1000x1756 | 0 of 1280x1960 |
| `#how-i-work` | 0 of 390x1402 | 0 of 744x900 | 0 of 1000x900 | 0 of 1280x900 |
| `#toolbelt` | 0 of 390x1371 | 0 of 744x1546 | 0 of 1000x962 | 0 of 1280x962 |
| `#contact` | 0 of 390x675 | 0 of 1024x560 | 0 of 1280x560 | 0 of 1600x560 |
| rail | not shown | 0 of 278x900 | 0 of 278x900 | 0 of 318x900 |
| full page | 0 of 390x8889 | 0 of 1024x6990 | 0 of 1280x5863 | 0 of 1600x6060 |

The live and build full-page PNGs are byte-identical, so only the build file is stored (hashes in `pixel-diff.json`
`identicalImages`): [390](screenshots/pvue-14/full-390-build.png), [1024](screenshots/pvue-14/full-1024-build.png),
[1280](screenshots/pvue-14/full-1280-build.png), [1600](screenshots/pvue-14/full-1600-build.png). Per-row data:
`screenshots/pvue-14/pixel-diff.json`.

## AC2: fonts, spacing, colors, images, posters, navigation, cards, footer

Values checked per width (live equals build in every row except the one difference below), from
`screenshots/pvue-14/parity-live-vs-local.json`:

| Category | Checked per width | What |
| --- | --- | --- |
| box | 572 | position, size, display, position, visibility, opacity, overflow, transform of every element |
| font | 572 | font family, size, weight, style, line height, letter spacing, transform, align, decoration, white-space |
| color | 572 | text, background, borders, radius, shadows, text stroke, outline colors |
| spacing | 572 | padding, margin, gap, border widths |
| content | 8 | rendered text of each root, whitespace removed |
| fonts | 2 | `document.fonts` faces (Gloock, Instrument Sans 400/600/700, JetBrains Mono, Silkscreen; loaded or not) and the computed families in use |
| images | 50 | every `img` and `video`: source attributes, poster, natural size, `complete`, `paused`, `networkState`, `readyState`, attributes, rendered size |
| posters | 5 | GET of each poster: HTTP 200, image/jpeg, byte length and decoded size, 5 of 5 on the build |
| navigation | 8 | link lists (text, href, aria-label, aria-current, target, rel, tabindex) of every `nav` including the mobile dialog, anchor order, skip link, toggle/dialog/close attributes |
| cards | 8 | the six project cards in order (Masing's Business Platform, Agentic Loop, Hollow Hall, Kisetsu Spa, Hiraya, AltMobility), their row classes, hidden states, links and media; the two rows |
| footer | 3 | footer text, footer links (mailto, CV, GitHub, LinkedIn, Figma and source), rail CTA state at the top |
| metadata | 5 | title, lang, meta tags (description, Open Graph), icon and canonical links (the live page has no JSON-LD) |
| autoplay | 5 | the five videos play on both sides without the reduced-motion emulation |

The two-per-row and three-per-row card layouts are covered by the `box` rows of `.project-row` and `.project` at all
four widths. The dialog link list is compared even when the dialog is closed; the open dialog is compared as pixels
(see AC3).

## AC3: overflow, clipped text, overlapping controls, short views, menu open

Checked on the build by flow `parity` (`npm run verify -- flow parity --width 390,1024,1280,1600`, all steps pass,
[flow-parity.json](screenshots/pvue-14/flow-parity.json)) and, with the same code, on live by `parity-compare.mjs`
(`layout` in `parity-live-vs-local.json`: live and build agree at every width and view).

- Horizontal overflow: `scrollWidth - innerWidth` is 0 at the top of every section and at the page bottom (7 scroll
  positions) at all four widths, and in every view below.
- Clipped text: no element with `overflow` hidden or clip has content wider or taller than its box
  (`findClippedText`), at every position and view.
- Overlapping controls: no two visible links or buttons in the viewport intersect by more than 2px, ancestors and
  descendants skipped (`findOverlaps`), at every position and view. The rail "Let's build" button does not overlap
  the rail links or the footer CTA (it is hidden while the footer CTA is shown).
- Both helpers are tested on fixtures that overflow, clip and overlap (`src/parity.test.js`), so the checks can fail.

Short-height desktop (all under the `max-height: 850px` rule), each at the top, the story top (rail pinned) and the
page bottom; pixel diff live vs build is 0 changed in all nine shots:

| View | Build shots |
| --- | --- |
| 1024x600 | [top](screenshots/pvue-14/short-1024x600-top-build.png), [story](screenshots/pvue-14/short-1024x600-story-build.png), [bottom](screenshots/pvue-14/short-1024x600-bottom-build.png) |
| 1280x700 | [top](screenshots/pvue-14/short-1280x700-top-build.png), [story](screenshots/pvue-14/short-1280x700-story-build.png), [bottom](screenshots/pvue-14/short-1280x700-bottom-build.png) |
| 1600x720 | [top](screenshots/pvue-14/short-1600x720-top-build.png), [story](screenshots/pvue-14/short-1600x720-story-build.png), [bottom](screenshots/pvue-14/short-1600x720-bottom-build.png) |

Mobile menu open (`#menu-toggle` clicked; dialog fills the viewport, body scroll locked, close button inside the
viewport, no overflow, all 10 dialog links reachable by scrolling; 0 changed pixels against live):

| View | Dialog content / box | Build shot |
| --- | --- | --- |
| 390x844 | 844 / 844, fits | [menu-390x844-build.png](screenshots/pvue-14/menu-390x844-build.png) |
| 390x500 | 757 / 500, scrolls (`overflow-y: auto`) | [menu-390x500-build.png](screenshots/pvue-14/menu-390x500-build.png) |
| 844x390 (landscape) | 757 / 390, scrolls (`overflow-y: auto`) | [menu-844x390-build.png](screenshots/pvue-14/menu-844x390-build.png) |

## Differences for Kenneth

Every build-vs-live difference found is listed here with status "pending approval". Nothing is accepted by default.
9,528 values and 47 pixel clips were checked; 1 distinct difference (reported once per width, 4 rows):

| Selector / key | Live value | Build value | Cause | Screenshot | Status |
| --- | --- | --- | --- | --- | --- |
| navigation: anchor order (`[id]` elements in document order) | starts `menu-toggle, mobile-menu, menu-close, top, ...` | starts `app, menu-toggle, mobile-menu, ...` (same list otherwise) | The build has a `#app` Vue mount element from `index.html`; the live page has no wrapper. No visual, anchor or behavior effect. | [full-1280-build.png](screenshots/pvue-14/full-1280-build.png) is pixel-identical to live | pending approval |

### Live behavior preserved, for a possible later decision

These are not conversion differences (live and build behave the same, per pixels and per checks). They are reported
because the ticket asks for short-height views, and the build keeps the live behavior as the reference requires.

| Where | What | Evidence | Status |
| --- | --- | --- | --- |
| Rail, 1024x600 | While the rail is pinned (story at the top of the viewport) its lowest control (Email) ends at 703px in a 600px viewport, so GitHub, LinkedIn and Email are below the fold. The rail does not scroll. | [short-1024x600-story-build.png](screenshots/pvue-14/short-1024x600-story-build.png), `notes` in [flow-parity.json](screenshots/pvue-14/flow-parity.json) | pending approval, not changed |
| Rail, 1280x700 | Same rail, Email ends at 703px in a 700px viewport (3px short). | [short-1280x700-story-build.png](screenshots/pvue-14/short-1280x700-story-build.png) | pending approval, not changed |
| Rail, 1600x720 | Fits (703px in 720px). | [short-1600x720-story-build.png](screenshots/pvue-14/short-1600x720-story-build.png) | none |

### Notes (not differences in the rendered page)

- `video.currentSrc`: with reduced motion, the live script removes the source `src` after the browser may already
  have chosen it, so live reports a stale `currentSrc` for some videos and an empty one for others (timing, varies by
  run). The build never sets it (PVUE-12, `data-src` only). Both end in the same state: `src` removed, `data-src` set,
  `networkState` 3, `readyState` 0, paused, poster shown. The comparison uses those fields instead.
- A first draft of the comparison flagged mobile-header text spacing (`Kenneth Masing ☰` vs `Kenneth Masing☰` in a
  `display: none` header). That is the pretty-printed vs condensed whitespace; the rendered header at 390 is
  pixel-identical.

## Regressions

None found: zero unexplained rows (`parity-live-vs-local.json` `counts.unexplained` is 0), so there is no before/after.
Explained rows are only those in `docs/migration/capture/parity-known-differences.json` (the `#app` row above).

## Re-running

Needs Node 22, Chrome for Testing / headless shell under `~/.cache/ms-playwright` (or `CHROME_BIN`), network access to
the live site, and the read-only source clone for the first check. From the repository root:

    export PATH=/home/masings/.local/opt/node-v22.23.5-linux-x64/bin:$PATH
    npm ci && npm run lint && npm run format:check && npm test && npm run build
    node docs/migration/capture/compare.mjs --source ../portfolio-vue-source --out /tmp/live-vs-source.json   # exit 0: live == source
    npm run verify -- up --label pvue-14
    npm run verify -- doctor                                          # ok true
    npm run verify -- flow parity --width 390,1024,1280,1600 > docs/migration/screenshots/pvue-14/flow-parity.json
    node docs/migration/capture/parity-compare.mjs                    # about 2.5 minutes
    node docs/migration/capture/parity-compare.mjs --manifest-only    # after copying flow-parity.json in
    npm run verify -- down

`parity-compare.mjs` prints one line per width and view and ends with
`47 pixel rows, 9528 values checked, 4 differences, 0 unexplained; <n> files, <size> MiB`. It exits 1 when a row differs
and is not in `parity-known-differences.json`. It overwrites `screenshots/pvue-14/`; `--out <dir>` writes elsewhere.
Add `--baseline <dir of an earlier run>` to write `reproducibility.json`.

Reproducibility: the full run was done twice (the second with `--baseline` pointing at the first); all 47 rows agree
within 0.1% (largest change in changed-pixel ratio: 0) and every clip size is the same
([reproducibility.json](screenshots/pvue-14/reproducibility.json)). The timing-dependent fields (`currentSrc`, video
frames) are excluded as described above.

`npm test` checks the committed evidence (`src/parity.test.js`: manifest hashes, a row for every section at every
width, every difference has a status) and does not re-render.

## Known gaps

- Headless Chrome only (one engine, `deviceScaleFactor` 1). Firefox, Safari and high-DPI renders are not compared.
- Static states only: hover, focus rings and the scroll-driven rail highlight and footer CTA state are not pixel
  compared here (the `nav` flow and `nav-compare.mjs` from PVUE-11 cover hash navigation, `aria-current` and the CTA
  sweep; `dialog-media` from PVUE-12 covers keyboard and reduced motion).
- Video playback frames are not diffed; autoplay is compared as played or not.
- The live site can change after 2026-12-18; a changed live becomes the new reference and the run should be repeated.
- Evidence size: 7.4 MiB in 20 files (full pages at four widths are the bulk; live images are not stored twice).
