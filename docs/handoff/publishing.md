# Publishing requirements and checklists (PVUE-16)

**This document does not enable, trigger or schedule anything.** No deployment workflow exists in this repository
(`.github/workflows/ci.yml` runs on pull requests only and publishes nothing), and no DNS record, custom domain, existing
GitHub Pages source or production deployment was changed by this work. The live site https://kenneth.masings.com is still
served from the `portfolio-revamp` repository. Every step below is a future step that needs Kenneth's separate approval.

## Base path

Findings from the current code, then from a real run.

- `vite.config.js` sets no `base`, so Vite builds for the host root `/`.
- Root-relative references: `index.html` links `/favicon.svg` and `/apple-touch-icon.png`; `src/styles/site.css` has two
  `url("/assets/media/kenneth-chibi.png")` style references. Vite rewrites all of these when `base` is set.
- Relative references: the content files and `src/shell/siteLinks.js` use `assets/media/...`, `assets/icons/...` and
  `cv.pdf` (as the live page does). The browser resolves these against the page URL, not against `base`.
- URL guard: `src/lib/location.js` and `src/shell/useLocationGuard.js` replace any path other than `/` with `/` (a known
  `#section` is kept). This is the published behavior for unknown URLs (flow `unknown-url`).

Result of the base-path experiment (2026-12-18, Node 22.23.5, headless Chrome 159): `npm run build -- --base /x/` into a
scratch folder, served with `vite preview --base /x/`, opened at `/x/`
(`docs/handoff/verify/base-path-build.txt`, `docs/handoff/verify/base-path-probe.txt`).

- Build: succeeds. `index.html` gets `/x/favicon.svg`, `/x/apple-touch-icon.png`, `/x/assets/index-*.js|css`; the two CSS
  `url(...)` become `/x/assets/media/...`.
- Page: **broken**. The URL guard replaced `/x/` with `/`, so every relative path then resolved against `/`: 21 of 45 images
  broken, 18 requests returned 404 (`/assets/media/*-poster.jpg`, `*.mp4`, `/assets/icons/*.svg`), the résumé link pointed to
  `/cv.pdf`.
- Control, same probe against the normal build served at `/` (`docs/handoff/verify/root-probe.txt`): 0 of 45 images broken, no
  failed response.

So setting `base` alone is not enough, and the build **works only when served at the host root** (for example
`kenneth.masings.com`). A project-page URL such as `https://<user>.github.io/portfolio-vue/` is not supported today. Serving
from a sub-path needs a code change in its own ticket, which this ticket does not make (docs only): make the guard base-aware
(compare against `import.meta.env.BASE_URL`), and resolve the relative media, icon and résumé paths against `BASE_URL`
(or make them root-relative), then re-run flows `assets`, `anchors`, `unknown-url`, `quality` and `parity` at that sub-path.

## Hosting and fallback

Requirements for any host:

- Static files only: the contents of `dist/` from `npm run build`. No server code, no API, no environment variables.
- Serve at the host root of its own hostname (see Base path). HTTPS required: the canonical, `og:url` and `og:image` are
  `https://kenneth.masings.com/...`.
- `/` returns `index.html`. Every other URL must either get `index.html` (SPA fallback: the app then replaces the path with
  `/` in JavaScript) or the host's own 404 page. A server rewrite is not required. Decide at cutover; flow `unknown-url` shows
  what the app does when it does get `index.html`.
- Content types: `.mp4` as `video/mp4` and the host must answer range requests (video seeking and iOS playback), `.pdf` as
  `application/pdf`, `.svg` as `image/svg+xml`, `.webp`, `.png`, `.jpg` as images. `cv.pdf` is linked at `cv.pdf` and must keep
  that name.
- Cache: `dist/assets/index-*.js|css` are content-hashed (long cache is safe); `index.html` and the files in `public/` keep
  stable names (use revalidation, or a short cache).
- No `CNAME` file in this repository (`src/assets.test.js` fails if one appears). The host or the deploy step supplies the
  custom domain when Kenneth decides.

For reference only (read-only clone, not copied here): `portfolio-revamp` at `632236d` deploys its `site/` folder with a
GitHub Pages workflow (`.github/workflows/pages.yml`, on push to `main` and manual dispatch) and has `site/CNAME` set to
`kenneth.masings.com`. This repository has neither.

## Cutover checklist

Not started. All boxes are unchecked on purpose. Owner: Kenneth. Run only after a separate approval; each step that changes
a repository goes in its own pull request.

- [ ] Record the current state: GitHub Pages source (repository, branch or Actions), custom domain setting, DNS records and
      TTL for `kenneth.masings.com`, HTTPS enforcement, and the commit currently live.
- [ ] Confirm `main` of this repository is green (lint, format, test, build in CI) and `node docs/migration/capture/compare.mjs
      --source ../portfolio-vue-source` still reports live equal to source (or document the difference; live wins).
- [ ] Choose the host and the URL it will use (root of a hostname, per Base path). Decide the unknown-path behavior
      (SPA fallback or host 404).
- [ ] Add the deploy workflow or host configuration in its own pull request, with the Pages or host settings changed only
      by the owner. Not part of PVUE-16.
- [ ] Deploy to a staging URL first, not to `kenneth.masings.com`. Run flows `assets`, `anchors`, `unknown-url`,
      `quality` and `parity` against it, and open the four links that scripts cannot confirm (LinkedIn and the three Figma
      URLs) in a browser.
- [ ] Lower the DNS TTL ahead of the switch.
- [ ] Switch the Pages source or the DNS record and set the custom domain. Confirm HTTPS certificate, redirect from `http`,
      `/`, `/cv.pdf`, one video with range requests, and that the canonical URL is right.
- [ ] After the switch, compare the live page with the previous capture (`capture.mjs`, `compare.mjs`) and keep the
      results with the record from the first step.

## Rollback checklist

Needs the first cutover step (the recorded state) to have been written down before the switch.

- [ ] Restore the recorded Pages source (or host target) and the recorded custom domain setting.
- [ ] Restore the recorded DNS records; wait for the TTL to expire. Purge any CDN or host cache.
- [ ] Confirm `https://kenneth.masings.com` serves the previous build: re-run `node docs/migration/capture/compare.mjs
      --source ../portfolio-vue-source` and expect 54 of 54 files identical.
- [ ] Leave this repository unchanged so it can be fixed and tried again; record what failed in the ticket.

## What was verified for this document

See `docs/handoff/evidence.md`. The base-path result is from a real run (files above); the cutover and rollback lists are
checklists that were not executed, because executing them is outside this ticket.
