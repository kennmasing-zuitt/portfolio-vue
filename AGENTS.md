# AGENTS.md

Rules for AI agents and contributors working in this repository (`portfolio-vue`). They were approved by the
repository owner (Kenneth). If this file and a ticket disagree, stop and ask in the ticket.

## What this repository is

The Vue 3 port of the live portfolio at https://kenneth.masings.com (source: `portfolio-revamp`, a static HTML/CSS/JS site).
`src/` is now the portfolio app shell (PVUE-3): five section placeholders with the published ids and headings.
The Hollow Hall starter, its theme and `docs/design/` are gone. Content, tokens, fonts and media still come from
the live site and arrive with PVUE-4 to PVUE-9. Docs that describe the
portfolio live in `docs/migration/` (start at `docs/migration/README.md`).

## Source of truth and reference repositories

- The live site https://kenneth.masings.com is the visual and behavior reference. Preserve published content,
  design, anchors, card order and hidden states, contact and resume links, media and posters, metadata, fonts and tokens.
- Source clone `portfolio-vue-source` (`portfolio-revamp`) and Vue reference `portfolio-vue-reference`
  (`b640-csp3-te-masing`) are READ-ONLY. Never write, fetch into, branch or commit in them. Copy and adapt concepts only.
- If live and source differ, document the difference and keep the live version as the reference.
- No redesign, no new claims, no shopping/cart/auth/backend features, no API.

## Stack

Vue 3 (`<script setup>`), Vite, JavaScript. Single page with hash navigation. Minimal dependencies and no new UI
framework. Do not import the starter's Bootstrap/theme styling where it overrides the source design. Node 22.

## Workflow

- One Jira Task (PVUE-n) at a time. Never implement an Epic as separate work. Jira is the only tracker.
- Phases: plan (write `plan.md` before implementing), build, review, rework. Reviews check each acceptance
  criterion against evidence.
- Branch `pvue-<number>-<slug>` from the latest `origin/main`. Conventional commits. PR title ends with the ticket key,
  for example `docs: capture live portfolio reference and behavior inventory (PVUE-2)`.
- No unrelated changes. Remove listeners and observers on unmount.
- A task starts only when its blockers are merged.

## Authority: no merge, no deployment

- Do NOT merge any PR, enable auto-merge, push to `main`, change repository settings, deploy, change DNS or CNAME,
  or enable deployment workflows. The owner approves each merge separately. Stop at the PR hand-back.
- Never mark a Jira ticket Done before the merge is verified. Only transition or comment on the current ticket;
  do not create, edit or delete other issues.
- Do not print, commit or write secrets, tokens, or private personal data.

## Evidence rules

- Evidence must come from real runs: real renders for screenshots, real command output for checks. Never invent
  screenshots, outputs, test results or provider responses. No skipped tests, no fake passes.
- Evidence must be reproducible and reachable from the repo or the PR, not only from a temporary work folder.
- Checks to run and report in every PR: `npm ci`, `npm run lint`, `npm run format:check`, `npm test --if-present`,
  `npm run build`.
- The PR body states what changed, every acceptance criterion with its evidence, the checks, known gaps, that
  nothing is deployed, and names every newly added dependency.

## Ticket ownership

| Ticket  | Owns                                                                                                                                                                                                                                                                                                                                                            |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PVUE-2  | Documentation and reference capture only: `docs/migration/**` and this file. No Vue sections, no tooling.                                                                                                                                                                                                                                                       |
| PVUE-3  | App shell setup and the minimal test/CI/verify bootstrap: Vitest, `@vue/test-utils`, jsdom, `npm test`, a `pull_request` CI workflow (install, lint, format check, test, build; not deployment), and the verify CLI (`up`, `doctor`, `eval`, `flow --list`, `flow <name> --width`, `fit wide`, `down`). Replaces the starter AGENTS and design docs accurately. |
| PVUE-4  | Assets and tokens                                                                                                                                                                                                                                                                                                                                               |
| PVUE-6  | Shared layout markup                                                                                                                                                                                                                                                                                                                                            |
| PVUE-7  | Hero and Story                                                                                                                                                                                                                                                                                                                                                  |
| PVUE-8  | Project cards                                                                                                                                                                                                                                                                                                                                                   |
| PVUE-9  | Workflow and Toolbelt                                                                                                                                                                                                                                                                                                                                           |
| PVUE-11 | Scroll and CTA interaction wiring                                                                                                                                                                                                                                                                                                                               |
| PVUE-12 | Dialog and media accessibility                                                                                                                                                                                                                                                                                                                                  |
| PVUE-14 | Screenshot comparison                                                                                                                                                                                                                                                                                                                                           |
| PVUE-15 | Full quality proof                                                                                                                                                                                                                                                                                                                                              |
| PVUE-16 | Handoff docs only; no publishing                                                                                                                                                                                                                                                                                                                                |

Earlier component tickets expose the refs and state hooks later tickets need without completing the later scope.
Later tickets prove and finish code already present rather than rewriting it.

## Reference-capture scripts

`docs/migration/capture/capture.mjs` and `compare.mjs` are provenance for the PVUE-2 evidence, written with Node
built-ins only. They are not repo tooling: not in `package.json`, not run by CI, not part of the app. See
`docs/migration/README.md` to re-run them.

## Commands

    npm ci
    npm run lint
    npm run format:check
    npm test
    npm run build

Use Node 22. `npm test` runs Vitest once (jsdom, `src/**/*.test.js`). CI (`.github/workflows/ci.yml`) runs the
same five commands on pull requests only; there is no deployment workflow.

## Verify CLI

`npm run verify -- <command>` builds the app, serves the production build with `vite preview` and drives it in
headless Chrome (needs a Chromium under `~/.cache/ms-playwright` or `CHROME_BIN`). `scripts/verify/core.mjs` and
`cli.mjs` are copies of the Hermes skill `verify-core` (version 1): change the skill first, not these files.
`scripts/verify/project.mjs` is this repository's layer.

    npm run verify -- up --label <name>      build, serve, open Chrome; evidence in .verify/evidence/<name>/
    npm run verify -- doctor                 processes, build freshness, shell checks
    npm run verify -- eval "<js>"            run JavaScript in the page
    npm run verify -- flow --list            flows: shell, anchors, assets, layout, hero-story, work, how-toolbelt, nav, dialog-media, parity, unknown-url, quality
    npm run verify -- flow <name> --width 390,1440
    npm run verify -- fit wide               no horizontal overflow at 1440 and 1920, anchors present
    npm run verify -- down                   stop what `up` started (evidence is kept)

`.verify/` is git-ignored. New sections add their own flow to `project.mjs`.
