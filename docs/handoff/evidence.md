# Evidence index: parity and quality (PVUE-16)

What was proven, where the proof is, and what this ticket did and did not change. Numbers here are quoted from the linked
files or from the logs in `docs/handoff/verify/` (runs of 2026-12-18); re-run the commands to refresh them.

## Nothing live was changed

No DNS record, custom domain, existing GitHub Pages source or production deployment was changed by PVUE-16 or by any
earlier conversion ticket. This repository has no deployment workflow and no `CNAME`; `.github/workflows/ci.yml` runs on pull
requests only, and `src/handoff.test.js` fails if that changes. The live site is still served from `portfolio-revamp`.
PVUE-16 adds documentation and one Vitest file; `docs/handoff/verify/scope.txt` is the `git diff --stat` against `origin/main`.
`portfolio-vue-source` and `portfolio-vue-reference` were only read (`git status --porcelain` empty before and after, in
`docs/handoff/verify/clones.txt`).

## Reference

| Item | Where |
| --- | --- |
| Live site vs source `portfolio-revamp` at `632236d`: 54 of 54 files identical (2026-12-18) | `docs/migration/reference-snapshot.md`, `docs/migration/capture/live-vs-source.json` |
| Content, links, hidden states, media and metadata of the live page | `docs/migration/content-inventory.md`, `docs/migration/assets-inventory.md`, `docs/migration/behavior-checklist.md` |
| Where tokens, CSS, fonts and the 49 static files live here | `docs/migration/assets-carryover.md` |

## Visual parity (PVUE-14)

[visual-parity.md](../migration/visual-parity.md): the production build against the live site at 390, 1024, 1280 and 1600 CSS
pixels. 0 changed pixels in 47 clips (the diff is shown to detect a 1px shift), 9,528 compared values (geometry, fonts, colors,
spacing, media, navigation, cards, footer, metadata, content) agree except one structural item: the build has a `#app` mount
element the live page lacks, with no visual, anchor or behavior effect. It is listed for Kenneth as "pending approval",
together with the live short-viewport rail behavior that was kept as published. Screenshots and manifest (sha256 and bytes):
`docs/migration/screenshots/pvue-14/`.

## Quality (PVUE-15)

[quality-proof.md](../migration/quality-proof.md): install, lint, format, tests and build; the 50 links against the live table;
résumé, icons, 45 images and 5 videos with posters; metadata against the live head; keyboard and dialog behavior; heading
outline and alt text; reduced motion; no page errors or failed requests; scope. Evidence: `docs/migration/screenshots/pvue-15/`.
Known gaps recorded there and still open:

- The mobile menu `<dialog>` has no accessible name, as on the live page; left for Kenneth to decide.
- LinkedIn (999) and the Figma URLs (405) cannot be confirmed from a script; open them in a browser.
- Headless Chrome only. No full WCAG audit, no contrast measurement, no screen-reader, Firefox, Safari or real-device run.

## PVUE-16 runs (this ticket)

Baseline re-run on the unchanged app, to show the handoff change did not alter it. Logs in `docs/handoff/verify/`.

| Check | Result | Log |
| --- | --- | --- |
| `npm ci`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` | all five exit 0; Vitest 20 files, 202 tests passed (187 before this ticket, plus 15 in `src/handoff.test.js`) | `docs/handoff/verify/checks.txt` |
| `npm run verify -- doctor` | ok, build matches the source and dist/ | `docs/handoff/verify/doctor.json` |
| `flow assets --width 390,1440` | ok | `docs/handoff/verify/flow-assets.json` |
| `flow anchors --width 390,1440` | ok | `docs/handoff/verify/flow-anchors.json` |
| `flow unknown-url --width 390,1440` | ok | `docs/handoff/verify/flow-unknown-url.json` |
| `flow parity --width 390,1440` | ok | `docs/handoff/verify/flow-parity.json` |
| `flow quality --width 390,1440` | ok | `docs/handoff/verify/flow-quality.json` |
| `fit wide` (no horizontal overflow at 1440 and 1920) | ok | `docs/handoff/verify/fit-wide.json` |
| Base-path experiment (`--base /x/`) | page broken at `/x/`; root build fine | `docs/handoff/verify/base-path-build.txt`, `docs/handoff/verify/base-path-probe.txt`, `docs/handoff/verify/root-probe.txt` |

No new screenshots: this ticket changes no rendered page. The existing screenshots are linked above.

## Known gaps for the handoff

- The build works only at a host root; serving from a sub-path needs a code change (`docs/handoff/publishing.md`).
- Hosting, SPA fallback or 404, and the deploy workflow are Kenneth's decisions; none is made here.
- The cutover and rollback checklists are not executed.
