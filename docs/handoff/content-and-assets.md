# Content and assets: where things are maintained (PVUE-16)

Every path below was checked against `git ls-files` when this page was written, and `src/handoff.test.js` fails if a
path named in backticks stops existing. The live site https://kenneth.masings.com is the reference: change published
copy, links or media only when the live site changes, then re-run the checks in the last column.

| What | Where | How to change it | How to check |
| --- | --- | --- | --- |
| Project cards (6, in published order; no card is hidden at any width) | `src/content/projects.js` (`PROJECTS`, then `WORK` for featured card and the two groups) | Edit the object for that card. Order comes from `WORK`, not from the array. Copy keeps the live spelling (straight apostrophes, en dash in "2026 – now"). | `src/content/projects.test.js`, `src/sections/work.test.js`; `npm run verify -- flow work` and `flow parity` |
| Hero copy and title block | `src/content/hero.js` | Edit the strings. | `src/layout/hero.test.js`, `flow hero-story` |
| Story timeline and experience cards | `src/content/story.js` | Edit the data. | `src/sections/story.test.js`, `flow hero-story` |
| How I work (lanes, 11 steps, phases, stats) | `src/content/workflow.js` | Edit the data; the diagram and the mobile list both read it. | `src/sections/how-toolbelt.test.js`, `flow how-toolbelt` |
| Toolbelt | `src/content/toolbelt.js` | Edit the data. | `src/sections/how-toolbelt.test.js`, `flow how-toolbelt` |
| Section links, email, GitHub, LinkedIn, Figma, source repository | `src/shell/siteLinks.js` | Edit the constant. Rail, mobile dialog, top bar and footer all read from this file. | `src/layout/layout.test.js`, `flow quality` (50 `a[href]` against the live table) |
| Résumé | link: `CV_HREF = "cv.pdf"` in `src/shell/siteLinks.js` (relative, as on live). File: `public/cv.pdf` | Overwrite `public/cv.pdf` with the new PDF, keep the name. Then update the `cv.pdf` entry (`bytes`, `liveSha256`, `sourceSha256`) in `docs/migration/reference-snapshot.json`, because `src/assets.test.js` compares every public file with that snapshot. | `src/assets.test.js`, `flow assets` (served with `application/pdf`, size and bytes), `flow quality` |
| Preview media | `public/assets/media/`: five MP4 and poster pairs (`staging-hub`, `hollow-hall`, `kisetsu-spa`, `hiraya`, `altmobility`), the workflow diagram (`agentic-loop-diagram.webp`, `agentic-loop-diagram-full.png`), the two chibi images, `og-image.jpg` | Replace the file under the same name, or add a new pair and point the card at it. The `video` helper in `src/content/projects.js` builds `assets/media/<name>.mp4` and `assets/media/<name>-poster.jpg` from the name. Keep the poster: reduced-motion visitors see it instead of the video. | `src/assets.test.js`, `flow assets` (posters decode), `flow work`, `flow dialog-media` |
| Icons | `public/assets/icons/` (31 SVG). Referenced from `src/content/*.js` and `src/shell/siteLinks.js` as `assets/icons/<name>.svg` | Replace or add the SVG, then reference it from the content file. | `src/assets.test.js`, `flow assets` |
| Favicon and touch icon | `public/favicon.svg`, `public/apple-touch-icon.png`, linked from `index.html` | Replace the file. | `flow assets`, `flow quality` |
| Design tokens | `src/styles/tokens.css` (90 custom properties plus the `.mode-deep` and `.mode-mid` bands) | Edit the value. Rules that use them are in `src/styles/site.css`; both are imported once from `src/main.js`. | `src/styles.test.js`, `flow parity` |
| Fonts | `index.html` (`preconnect` links and one Google Fonts stylesheet: Gloock, Instrument Sans, JetBrains Mono, Silkscreen) | Change the `family=` list. Fonts are not self-hosted; this is the one external service the page depends on. | `flow parity` (font family, size, weight on both sides) |
| Page metadata: title, description, canonical, Open Graph, Twitter card, theme colour | `index.html` | Edit the tag. `canonical`, `og:url` and `og:image` carry the live host `https://kenneth.masings.com`. | `flow quality` (head compared with the live head), `docs/migration/screenshots/pvue-15/meta.json` |

## Rules

- The live site wins. Do not rewrite copy, reorder cards, add claims, or change colours, type or spacing to taste.
- After changing anything above, run the five checks from `README.md`, then `npm run verify -- flow parity --width 390,1440`
  against a build, and re-run `node docs/migration/capture/compare.mjs --source ../portfolio-vue-source` to see whether live
  and source still agree. Document any difference in `docs/migration/reference-snapshot.md` and keep the live version.
- Static files stay in `public/` at their live paths. `src/assets.test.js` fails when one is missing, renamed or different
  in bytes, and when a `CNAME` file appears.
- Media paths in the content files are relative (`assets/...`) on purpose, as on the live page. Read the base-path section of
  `docs/handoff/publishing.md` before serving the build from anywhere but the host root.
- Two CSS rules use absolute URLs: `url("/assets/media/kenneth-chibi.png")` and `url("/assets/media/kenneth-chibi-lying.png")`
  in `src/styles/site.css` (the only edits made when the file moved from `assets/css/`, listed in
  `docs/migration/assets-carryover.md`). Vite rewrites them under a `base`; see `docs/handoff/publishing.md`.
