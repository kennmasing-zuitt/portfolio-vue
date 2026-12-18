# Assets carry-over (PVUE-4)

Where the live portfolio's tokens, styles, fonts and static files now live in this repository, and how each was
checked. Source: `portfolio-revamp` at `632236d` `site/`, byte-identical to https://kenneth.masings.com on 2026-12-18
(`reference-snapshot.json`). The source repository was only read.

## Decisions

- Static files are in `public/` at their live paths, so markup written in later tickets uses the same `src`, `href` and
  `poster` values as the live page, and Vite serves them unchanged (`/assets/icons/...`, `/assets/media/...`, `/cv.pdf`).
- `src/styles/tokens.css` and `src/styles/site.css` are imported once, globally, from `src/main.js` in live order
  (tokens, then site). Later tickets reuse the live class names, so all 20 live `@media` blocks apply unchanged.
- Fonts stay on Google Fonts, as on the live site: the same two `preconnect` links and one `css2` stylesheet link are in
  `index.html` (Gloock 400, Instrument Sans 400/600/700, JetBrains Mono 400, Silkscreen 400). This is the one intentional
  external service. No fonts are self-hosted.
- `og:image` in `index.html` stays the absolute published URL `https://kenneth.masings.com/assets/media/og-image.jpg`:
  crawlers need an absolute URL and it is metadata, not a page request. The same file is also in `public/`.

## CSS

| Live file | Destination | Difference from live |
| --- | --- | --- |
| `assets/css/tokens.css` (2956 bytes) | `src/styles/tokens.css` | none, same sha256 (`3b8ba2100748`) |
| `assets/css/site.css` (41940 bytes) | `src/styles/site.css` | two `url()` paths only |

The two edits in `site.css`, needed because the file moved out of `assets/css/`:

| Line | Live | Here |
| --- | --- | --- |
| 2147 | `url("../media/kenneth-chibi.png")` | `url("/assets/media/kenneth-chibi.png")` |
| 2168 | `url("../media/kenneth-chibi-lying.png")` | `url("/assets/media/kenneth-chibi-lying.png")` |

`src/styles.test.js` swaps the two paths back and compares the result with the live sha256, which proves nothing else
changed. `.prettierignore` lists `src/styles/` so `npm run format` keeps the CSS byte-comparable with live (the repository
formats with 4 spaces, the live CSS uses 2).

## Static files (49)

Every row was copied with `cp` and its sha256 compared with the live hash in `reference-snapshot.json`
(`src/assets.test.js` repeats the check on every `npm test`). `favicon.svg` was already in `public/` with the live hash.

| Live path | Destination | Bytes | sha256 (prefix) |
| --- | --- | --- | --- |
| `apple-touch-icon.png` | `public/apple-touch-icon.png` | 2557 | `f9e9e034cf63` |
| `assets/icons/claude-icon.svg` | `public/assets/icons/claude-icon.svg` | 2031 | `1c5ccdefc392` |
| `assets/icons/digital-ocean.svg` | `public/assets/icons/digital-ocean.svg` | 636 | `a87cf29628a8` |
| `assets/icons/docker-icon.svg` | `public/assets/icons/docker-icon.svg` | 797 | `d90e0e6bb208` |
| `assets/icons/express.svg` | `public/assets/icons/express.svg` | 3624 | `935f6f4c7997` |
| `assets/icons/figma.svg` | `public/assets/icons/figma.svg` | 580 | `6876f8b8564c` |
| `assets/icons/github-actions.svg` | `public/assets/icons/github-actions.svg` | 3087 | `8e3f23f6590d` |
| `assets/icons/google-cloud.svg` | `public/assets/icons/google-cloud.svg` | 1069 | `df2447dbd87c` |
| `assets/icons/graphql.svg` | `public/assets/icons/graphql.svg` | 1651 | `69052c21c846` |
| `assets/icons/jira.svg` | `public/assets/icons/jira.svg` | 1017 | `144537bd8fc1` |
| `assets/icons/lucide-mail.svg` | `public/assets/icons/lucide-mail.svg` | 292 | `8e17ab332ba9` |
| `assets/icons/mongodb-icon.svg` | `public/assets/icons/mongodb-icon.svg` | 569 | `01f1b1266254` |
| `assets/icons/ms-api.svg` | `public/assets/icons/ms-api.svg` | 349 | `0e96833cca70` |
| `assets/icons/ms-code.svg` | `public/assets/icons/ms-code.svg` | 207 | `1a404e17e626` |
| `assets/icons/ms-dns.svg` | `public/assets/icons/ms-dns.svg` | 487 | `b33fdbf7ead9` |
| `assets/icons/ms-open-in-new.svg` | `public/assets/icons/ms-open-in-new.svg` | 255 | `b3bb33757e16` |
| `assets/icons/nextjs-icon.svg` | `public/assets/icons/nextjs-icon.svg` | 879 | `98a4a0734c3f` |
| `assets/icons/nginx.svg` | `public/assets/icons/nginx.svg` | 814 | `edee937372ed` |
| `assets/icons/nodejs-icon.svg` | `public/assets/icons/nodejs-icon.svg` | 1577 | `2e8c966794c8` |
| `assets/icons/openai-icon.svg` | `public/assets/icons/openai-icon.svg` | 1589 | `8e55feee1a12` |
| `assets/icons/postgresql.svg` | `public/assets/icons/postgresql.svg` | 6739 | `61a08d8fc551` |
| `assets/icons/python.svg` | `public/assets/icons/python.svg` | 1316 | `11e3d0ab130f` |
| `assets/icons/react.svg` | `public/assets/icons/react.svg` | 3695 | `f76f0d5f4ac4` |
| `assets/icons/si-github.svg` | `public/assets/icons/si-github.svg` | 839 | `0d6fb273bf5a` |
| `assets/icons/si-langgraph.svg` | `public/assets/icons/si-langgraph.svg` | 220 | `0e0478096828` |
| `assets/icons/si-linkedin.svg` | `public/assets/icons/si-linkedin.svg` | 541 | `80babb27157e` |
| `assets/icons/slack-icon.svg` | `public/assets/icons/slack-icon.svg` | 1252 | `322a8feca785` |
| `assets/icons/tailwindcss-icon.svg` | `public/assets/icons/tailwindcss-icon.svg` | 778 | `e50a88461be0` |
| `assets/icons/terraform-icon.svg` | `public/assets/icons/terraform-icon.svg` | 334 | `09c2562f6ff8` |
| `assets/icons/typescript-icon.svg` | `public/assets/icons/typescript-icon.svg` | 1143 | `b5809eb8a22e` |
| `assets/icons/vitest.svg` | `public/assets/icons/vitest.svg` | 1112 | `7473ea4ce378` |
| `assets/icons/vue.svg` | `public/assets/icons/vue.svg` | 326 | `8e8238eb23b0` |
| `assets/media/agentic-loop-diagram-full.png` | `public/assets/media/agentic-loop-diagram-full.png` | 224852 | `99ed1a8656d7` |
| `assets/media/agentic-loop-diagram.webp` | `public/assets/media/agentic-loop-diagram.webp` | 67328 | `d8407cab6dd0` |
| `assets/media/altmobility-poster.jpg` | `public/assets/media/altmobility-poster.jpg` | 40630 | `0bd104ee669a` |
| `assets/media/altmobility.mp4` | `public/assets/media/altmobility.mp4` | 194324 | `388505b7a338` |
| `assets/media/hiraya-poster.jpg` | `public/assets/media/hiraya-poster.jpg` | 38006 | `4890d1fe2ab3` |
| `assets/media/hiraya.mp4` | `public/assets/media/hiraya.mp4` | 168200 | `619e4f0e8730` |
| `assets/media/hollow-hall-poster.jpg` | `public/assets/media/hollow-hall-poster.jpg` | 42129 | `ad866b627550` |
| `assets/media/hollow-hall.mp4` | `public/assets/media/hollow-hall.mp4` | 355619 | `e4a2b91f662f` |
| `assets/media/kenneth-chibi-lying.png` | `public/assets/media/kenneth-chibi-lying.png` | 2984 | `525832672d8c` |
| `assets/media/kenneth-chibi.png` | `public/assets/media/kenneth-chibi.png` | 3687 | `869e45cb2204` |
| `assets/media/kisetsu-spa-poster.jpg` | `public/assets/media/kisetsu-spa-poster.jpg` | 73916 | `0f3e4f1dab5c` |
| `assets/media/kisetsu-spa.mp4` | `public/assets/media/kisetsu-spa.mp4` | 130279 | `1d2afebead4d` |
| `assets/media/og-image.jpg` | `public/assets/media/og-image.jpg` | 152265 | `d55cba271a2e` |
| `assets/media/staging-hub-poster.jpg` | `public/assets/media/staging-hub-poster.jpg` | 44291 | `34a5fb891ec2` |
| `assets/media/staging-hub.mp4` | `public/assets/media/staging-hub.mp4` | 127267 | `28c610366310` |
| `cv.pdf` | `public/cv.pdf` | 10266 | `ac8a593bc508` |
| `favicon.svg` | `public/favicon.svg` | 318 | `1957902acc34` |

## Not copied

| Live file | Why |
| --- | --- |
| `assets/js/site.js` | Behavior; owned by PVUE-11 (scroll and CTA wiring) and PVUE-12 (dialog and media) |
| `index.html` | Rebuilt as the Vue shell; head metadata was carried over in PVUE-3, fonts link added here |
| `CNAME` | Deployment/DNS; out of scope. `assets.test.js` asserts it is absent |
| `.github/workflows/pages.yml` (source) | No deployment workflow. `assets.test.js` asserts none exists |
| source `README.md`, `DESIGN.md`, `.impeccable`, `.htmlvalidate.json` | Source-repository tooling and docs, not site content |

## Hollow Hall inventory

The starter's media and styles were removed in PVUE-3: before this change `public/` held only the live `favicon.svg` and
`src/` had no CSS. Nothing from the starter was added back. What remains with a Hollow Hall name:

| Item | Kept because |
| --- | --- |
| `public/assets/media/hollow-hall.mp4`, `hollow-hall-poster.jpg` | The live portfolio's own Hollow Hall project card (published content, card order preserved), not starter media |
| `public/assets/icons/vitest.svg` | In the live tree though unreferenced there; kept so the published tree is carried over whole |

`src/assets.test.js` fails if `public/` holds any file outside the live inventory. `src/shell.hygiene.test.js` still
bans Hollow Hall branding and starter libraries from `src/`, and `package.json` has no Bootstrap or theme dependency.

## Evidence

`npm run verify -- flow assets --width 390,1440` (JSON and both screenshots in `screenshots/pvue-4/`): computed tokens and
body styles, six font faces loaded, HTTP 200 with the right type and byte length for all 49 files, five posters
decoded, and request hosts limited to the preview origin, `fonts.googleapis.com` and `fonts.gstatic.com`.
The shots show the unstyled section placeholders; visual comparison with live is PVUE-14.
