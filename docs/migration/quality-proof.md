# Quality proof (PVUE-15)

Proof that the Vue build of https://kenneth.masings.com behaves as a production page. Nothing in `src/` (app code),
`public/`, the styles, CI or the Vite config changed: every check passed on the PVUE-14 build (main at `f12a05a`), so no
fix was needed. All output below comes from real runs on 2026-12-18 (Node 22.23.5, headless Chrome, `vite preview` of the
production build). Evidence is in `docs/migration/screenshots/pvue-15/`; `manifest.json` lists bytes and sha256 of every file.

| Criterion | Result | Evidence |
| --- | --- | --- |
| AC1 install, build, lint, format, tests | pass | [npm-ci](screenshots/pvue-15/npm-ci.txt), [lint](screenshots/pvue-15/lint.txt), [format-check](screenshots/pvue-15/format-check.txt), [test](screenshots/pvue-15/test.txt), [build](screenshots/pvue-15/build.txt) |
| AC2 links and media on the served build | pass; 4 external links block scripts (re-checked) | [links.json](screenshots/pvue-15/links.json), [flow-quality.json](screenshots/pvue-15/flow-quality.json) |
| AC3 metadata | pass; 2 equivalent differences from the live head | [meta.json](screenshots/pvue-15/meta.json) |
| AC4 accessibility | pass for the checks listed; one known gap (dialog name) | [a11y.json](screenshots/pvue-15/a11y.json), [flow-dialog-media.json](screenshots/pvue-15/flow-dialog-media.json) |
| AC5 errors, failed assets, starter pages | pass | [errors.json](screenshots/pvue-15/errors.json), [flow-unknown-url.json](screenshots/pvue-15/flow-unknown-url.json) |
| AC6 scope | pass | [scope.txt](screenshots/pvue-15/scope.txt) |

## AC1 Install, build, lint, format, tests

`rm -rf node_modules && npm ci`, then `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, each with
`> log; echo exit=$?`. The five logs end with `exit=0`. Vitest ran 19 files and 187 tests, all passed. "Interaction
tests" are the existing `useMobileMenu`, `useSectionNav`, `useReducedMotionVideos`, `useEventListener`, `useMediaQuery`,
App, layout, hero, story, work and how-toolbelt tests plus the new `src/quality.test.js` (35 tests: `checkMeta`,
`classifyExternal`, `headingOutline`, link table, request verdicts, `dist/` scan, hygiene, and the committed evidence).
A baseline run on `f12a05a` before any change gave 18 files and 152 tests, all five commands exit 0.
`test.txt` is written by the run that also reads this folder, so `quality.test.js` checks the exit code of the other four
logs and the PR's CI run checks the test command itself.

## AC2 Links and media on the served build

`npm run verify -- up --label pvue-15` built and served `dist/`; `doctor` reported ok with build freshness (revision
`5bc8e50`). Flow `quality` at 390 and 1440 (50 and 46 steps, all ok):

- The 50 `a[href]` on the page equal the live table in `content-inventory.md`, in order: zone, href, target, rel and
  aria-label. 20 external anchors all have `target="_blank"` and `rel` containing `noopener`; every anchor has an accessible name.
- All 7 in-page targets exist (`main`, `top`, `story`, `work`, `how-i-work`, `toolbelt`, `contact`). Real mouse clicks on
  each section link keep the hash on `/` and land on an existing id: 5 in the mobile dialog at 390, 10 (rail and top bar)
  at 1440. The footer has no section links, as on the live page.
- `cv.pdf`: 200, `application/pdf`, 10266 bytes, sha256 equal to `public/cv.pdf`. `/favicon.svg` 200 `image/svg+xml`,
  `/apple-touch-icon.png` 200 `image/png`, `link[rel=icon]` is `/favicon.svg`.
- 45 images: HTTP 200, image type, decoded when rendered. 5 videos: MP4 and poster HTTP 200, posters decode.
- `flow assets` (49 public files served with their own type and size, posters decode) and `flow anchors` (5 hashes at
  390 and 1440) pass.

External destinations (`quality-check.mjs`, from the terminal, 2026-12-18): 16 distinct URLs.

- 12 return 200: the github.com profile and 6 repositories, the four `*.masings.com` demos, and `staging-hub`.
- 4 are `blocked-by-service`, not broken: LinkedIn returns 999 and the three Figma URLs return 405 (CloudFront) to scripts.
  Each was requested four times (HEAD, GET, and GET twice with a browser User-Agent) with the same answer, and each URL
  is linked on the live page. They are unverifiable from a terminal, not shown to be unreachable; open them in a browser to confirm.
- `mailto:kennethmasing@gmail.com` is not HTTP and is not requested.

## AC3 Metadata

The flow reads the served `/` head; `quality-check.mjs` fetched `https://kenneth.masings.com/` (HTTP 200, 2026-12-18)
and compared field by field: `lang`, title, description, canonical, `og:type`, `og:title`, `og:description`, `og:url`,
`og:image`, `twitter:card`, `theme-color`, icon, apple-touch-icon, and the list of meta names (no extra tags).

- All fields equal the live ones. Two differ in spelling only and resolve to the same URL: live writes
  `href="favicon.svg"` and `href="apple-touch-icon.png"`, `index.html` writes `/favicon.svg` and `/apple-touch-icon.png`
  (listed as `equivalent: true` in `meta.json`).
- Canonical, `og:url` and `og:image` are on `https://kenneth.masings.com/`. Every absolute URL in `<head>` is on that host
  or one of the two Google font hosts; no `localhost`, preview, `*.pages.dev` or `github.io` URL. No domain, CNAME or DNS was touched.
- `og-image.jpg` served from `dist` decodes as 1200x630.

## AC4 Accessibility

Automated checks of the served page at 390 and 1440 (a full WCAG audit and screen-reader runs were not done, see gaps).

- Keyboard: real `Tab` key events until focus leaves the page. 23 stops at 390 and 38 at 1440, equal to the number of
  visible links and buttons; the first is the skip link to `#main`; none is on a hidden element; every stop has an accessible
  name; DOM order is followed; every stop has a computed `3px solid` outline (`a:focus-visible` and `button:focus-visible`
  in `site.css`). Screenshots: [rail link](screenshots/pvue-15/focus-rail-link-1440.png),
  [project link 1440](screenshots/pvue-15/focus-project-link-1440.png),
  [project link 390](screenshots/pvue-15/focus-project-link-390.png),
  [menu button](screenshots/pvue-15/focus-menu-button-390.png), [dialog open](screenshots/pvue-15/dialog-open-390.png).
  `site.css` sets `scroll-behavior: smooth`, so a plain `focus()` scrolls after the read. The flow therefore calls
  `scrollIntoView({block: "center", behavior: "instant"})` and `focus({preventScroll: true})` before each shot, and a focus
  step fails unless the element is in the viewport (`inViewport` is also checked in `src/quality.test.js`). Each of the
  four focus images was looked at and shows the 3px outline on the named element.
- Dialog (390): a native `<dialog>` opened with `showModal()` (`:modal` is true); the toggle has `aria-label`,
  `aria-controls="mobile-menu"` and `aria-expanded` (false, true while open, false again). Focus moves to the close button
  on open; 11 Tab presses stay inside and end on it; Escape closes and returns focus to the toggle. `flow dialog-media`
  (PVUE-12; 20 steps at 390, 8 at 1440) passes again: Shift+Tab wrap, scroll lock, link click, resize to desktop, runtime
  reduced-motion changes.
- Headings: one `h1`, 25 visible headings, no skipped level, at both widths. The six sections (`top`, `story`, `work`,
  `how-i-work`, `toolbelt`, `contact`) each have `aria-labelledby` pointing at a heading.
- Images: all 45 `img` have an `alt` attribute. 44 are decorative icons with `alt=""` (20 of them inside links that have
  their own accessible name); the one informative image, the Agentic Loop diagram, has the alt "Agentic Loop multi-agent
  architecture diagram". The 5 project videos are `aria-hidden`. No exceptions.
- Reduced motion: with `prefers-reduced-motion: reduce` emulated and a real reload, all 5 videos have no `autoplay`, are
  paused, have no source loaded and show their posters ([390 work section](screenshots/pvue-15/reduced-motion-work-390.png),
  [1440](screenshots/pvue-15/reduced-motion-work-1440.png)). With no preference, all 5 have `autoplay` and a source, and the
  video in view plays (headless Chrome keeps off-screen ones paused). Runtime changes are covered by `flow dialog-media`.

## AC5 Errors, failed assets, starter pages

During one flow run per width (load, full-page scroll, dialog open and close at 390, every hash, `/does-not-exist`,
`/about#work`) a second DevTools connection recorded every request: 767 at 390 and 1005 at 1440.

- No uncaught exception and no `console.error` (`page.consoleErrors` empty).
- No local request failed or returned >= 400, and none was canceled.
- Hosts: the preview origin, `fonts.googleapis.com` and `fonts.gstatic.com` only; the font requests succeeded. Nothing
  went to `kenneth.masings.com` or any other host.
- `dist/` has 52 files: `index.html`, one `assets/index-*.js`, one `assets/index-*.css` and the 49 public files. No extra page
  and no starter text (`--bs-`, `bootstrap.min.*`, `vue-router`, `Count:`, `Add One`, `Hello Vue`). The word "Bootstrap" does
  appear in the bundle: Hiraya and AltMobility list it as a published tech chip. "Hollow Hall" is a published Work card, so
  it is not searched for.
- `flow unknown-url`: `/does-not-exist` becomes `/`, `/about#work` becomes `/#work`, no About page.
- `fit wide`: no horizontal overflow at 1440 and 1920, anchors in order.

External limitation: Google Fonts was reachable from this machine. Offline, the fonts would fall back to system fonts;
that is a fallback, not an error in the build.

## AC6 Scope

`screenshots/pvue-15/scope.txt` records `git diff --stat origin/main` and the checks below.

- Changed: `scripts/verify/project.mjs` (flow `quality`, its helpers, and `state` passed to a flow),
  `docs/migration/capture/quality-check.mjs`, `src/quality.test.js`, one line of `AGENTS.md` (`quality` in the flow list),
  and `docs/migration/` docs and evidence. No change to `public/`, `src/styles/`, any app component, CI,
  `vite.config.js`, `index.html`, `package.json` or `package-lock.json`.
- One workflow only (`ci.yml`), no `CNAME`, no `base` in `vite.config.js`. `assets.test.js` still passes (49 public files
  with the live bytes).
- `portfolio-vue-source` stayed at `632236d` and `portfolio-vue-reference` at `4640bda`, both with a clean `git status`
  before and after.
- No new dependency. Nothing is deployed; no domain, DNS or CNAME was changed.

## Known gaps

- The `<dialog id="mobile-menu">` has no `aria-label` or `aria-labelledby`, exactly as on the live page (its `nav` is
  labelled "Mobile navigation"). A screen reader may announce an unnamed dialog. Adding `aria-label` would be an invisible
  markup change; it is left for Kenneth to decide because this port keeps the live markup.
- Not done: a full WCAG audit, colour-contrast measurement, screen-reader runs, Firefox and Safari, real devices.
  Headless Chrome only.
- LinkedIn (999) and Figma (405) cannot be confirmed from a script; 12 of 16 external URLs were confirmed 200.
- In the no-preference case headless Chrome plays only the video in view; the others stay paused until scrolled to.

## Re-running

    export PATH=/home/masings/.local/opt/node-v22.23.5-linux-x64/bin:$PATH
    rm -rf node_modules && npm ci && npm run lint && npm run format:check && npm test && npm run build
    npm run verify -- up --label pvue-15
    npm run verify -- doctor
    npm run -s verify -- flow quality --width 390,1440 > docs/migration/screenshots/pvue-15/flow-quality.json
    npm run verify -- flow dialog-media --width 390,1440
    node docs/migration/capture/quality-check.mjs     # needs network; rewrites meta, links, a11y, errors, manifest
    npm run verify -- down

`quality-check.mjs` exits 1 when the build head differs from live (other than the icon spelling) or an external link is
broken. It is provenance for this evidence, not part of the app, not in `package.json`, and CI does not run it.
