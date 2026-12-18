# portfolio-vue

Vue 3 port of Kenneth Masing's portfolio, https://kenneth.masings.com. One page, hash navigation, no backend and no API.

Status: built, with visual parity and production-build quality proven against the live site (see
`docs/handoff/evidence.md`). It is **not deployed**: nothing in this repository publishes it, and no DNS, custom domain,
Pages source or production deployment was changed. Publishing requirements are in `docs/handoff/publishing.md`.

## Source reference

- Authority: the live site https://kenneth.masings.com. Where this repository and the live site differ, the live site is right.
- Original static source: https://github.com/kennmasing-zuitt/portfolio-revamp, commit `632236d`, byte-identical to the live
  site when compared on 2026-12-18 (`docs/migration/reference-snapshot.md`). Read-only; never written from here.
- This repository: https://github.com/kennmasing-zuitt/portfolio-vue.

## Prerequisites

- Node 22 and npm. The lockfile is `package-lock.json`, so use npm.
- Network access at run time: fonts load from Google Fonts through the links in `index.html`.
- Chrome or Chromium only for `npm run verify` and the capture scripts (`CHROME_BIN`, or a Chromium under
  `~/.cache/ms-playwright`). The app, tests and build do not need a browser.

## Commands

    npm ci                           install exactly what the lockfile says
    npm run dev                      Vite dev server
    npm run build                    production build into dist/
    npm run preview                  serve dist/ (run build first)
    npm run lint                     ESLint
    npm run format:check             Prettier check (npm run format writes)
    npm test                         Vitest, one run (jsdom, src/**/*.test.js)
    npm run verify -- <command>      build, serve and drive the production build in headless Chrome

Checks to run before a pull request: `npm ci`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`. CI
(`.github/workflows/ci.yml`) runs the same five on pull requests only; there is no deployment workflow.

`npm run verify` commands (details in `AGENTS.md`): `up --label <name>`, `doctor`, `eval "<js>"`, `flow --list`,
`flow <name> --width 390,1440`, `fit wide`, `down`. Flows: shell, anchors, assets, layout, hero-story, work,
how-toolbelt, nav, dialog-media, parity, unknown-url, quality. Evidence lands in `.verify/evidence/<name>/` (git-ignored).

## Repository layout

    index.html                 page head: title, description, canonical, Open Graph, icons, Google Fonts links
    vite.config.js             Vite and Vitest config (no base path set)
    public/                    served as-is at their live paths: cv.pdf, favicon.svg, apple-touch-icon.png,
                               assets/icons/ (31 SVG), assets/media/ (videos, posters, images)
    src/main.js                entry; imports the two global stylesheets
    src/App.vue                shell: skip link, mobile header and menu, hero, rail, main sections, footer
    src/layout/                top bar, side rail, mobile header and dialog menu, hero, footer
    src/sections/              Story, Work (project cards, media), How I work (workflow), Toolbelt
    src/content/               published copy as data: hero, story, projects, workflow, toolbelt
    src/composables/           menu, section highlighting, reduced-motion video, media query, listener cleanup
    src/shell/                 shared links (siteLinks.js) and the unknown-URL guard
    src/lib/location.js        any path other than / is replaced by /; known #section kept
    src/styles/                tokens.css (design tokens) and site.css (rules), copied from the live site
    src/test/                  Vitest setup and helpers
    scripts/verify/            verify CLI (core.mjs and cli.mjs are shared copies; project.mjs is this repository's layer)
    docs/migration/            reference capture, inventories, parity and quality proof, capture scripts
    docs/handoff/              content and asset guide, publishing requirements, evidence index
    .github/workflows/ci.yml   pull-request checks (the only workflow)

## Where to read next

- `AGENTS.md`: rules for contributors and agents (scope, evidence, no merge, no deployment).
- `DESIGN.md`: how tokens, fonts and media relate to the live site.
- `docs/handoff/content-and-assets.md`: where content, résumé, preview media and design tokens are maintained.
- `docs/handoff/publishing.md`: base path, hosting and fallback requirements, cutover and rollback checklists.
- `docs/handoff/evidence.md`: parity and quality evidence, and what was not changed.
- `docs/migration/README.md`: index of the reference capture and proofs.
