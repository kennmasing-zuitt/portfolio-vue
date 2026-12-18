# Hero and Story (PVUE-7)

Markup, content and tests for the hero body and the Story section. Copy comes from the live page
(`content-inventory.md`, "Hero" and "Story"); markup and class names come from `portfolio-revamp/site/index.html`
(commit `632236d`, lines 143-183 and 252-341, read-only). No CSS, `public/` or dependency change: `site.css` already
carries every rule. No scroll, observer or CTA logic (PVUE-11).

## Files

| File | Role |
| --- | --- |
| `src/content/hero.js` | `HERO`: statement, label, years line, title-block rows (`{label, lines[]}`) |
| `src/content/story.js` | `TIMELINE` (5 rows), `EXPERIENCE` (label, title, subtitle, 3 columns) |
| `src/layout/HeroSection.vue` | `section#top`: grid, top bar, `h1`, statement, licence block, title block; exposes `root` |
| `src/layout/HeroTitleBlock.vue` | `dl.title-block`, one `div > dt + dd` per row; a `lines` array renders a `<br />` between lines |
| `src/sections/StorySection.vue` | `section#story.section.story`, `h2#story-heading.label`; exposes `root` |
| `src/sections/StoryTimeline.vue` | `ol.timeline`, `li > span.year + div > h3 + p` per `TIMELINE` row |
| `src/sections/ExperienceCard.vue` | `article.experience[aria-labelledby=experience-theoria]`, header, three `div > h4.label + ul > li` columns |

The footer title block is not shared with `HeroTitleBlock.vue`: its `dd`s hold links. No component adds listeners or
observers, so there is nothing to remove on unmount (the tests still unmount and check the DOM is gone).

## Acceptance criteria and evidence

Evidence is under `docs/migration/screenshots/pvue-7/`. `flow-hero-story.json` is the output of
`npm run verify -- flow hero-story --width 390,768,1024,1440`. `text-diff.json` and `geometry-live-vs-local.json` come from
`docs/migration/capture/hero-story-compare.mjs`, which serves `portfolio-vue-source/site` on a loopback port (the source is
identical to live, see `reference-snapshot.md`) and drives the same Chrome as `verify up`. No request goes to
`kenneth.masings.com`.

| AC | Evidence |
| --- | --- |
| AC1 copy, location, title, resume, ids | `src/layout/hero.test.js`, `src/layout/layout.test.js` (link table, 5 `cv.pdf`); flow steps "published ids present", "h1", "statement", "label and years line", "two Resume links", per-width Resume visibility (top bar at 1024+, licence block at 390 only, neither at 768, as in `content-inventory.md`), "title block"; `text-diff.json`: rendered text and characters of `#top` and `#story` identical to the source at 390, 768, 1024 and 1440. The live hero has no availability line; "Open for work" stays in the rail and footer. |
| AC2 Story panels, chronology, links, artwork | `src/sections/story.test.js`; flow steps "timeline", "experience heading, label, subtitle", "experience columns Led 3, Shipped 2, Ran 2", "story has no links", "chibi sprite" per width (drawn at 1024 and 1440, absent at 390 and 768) and "chibi PNG served as image/png". The live Story has no links. Decorative: `.blueprint-grid`, `.dimension` (`aria-hidden`), chibi sprite (`.hero h1::after`, existing CSS). |
| AC3 semantic templates, no new claims | `v-for` for timeline rows, experience columns and title-block rows; no raw HTML (`src/shell.hygiene.test.js`); `src/content/content.test.js`; `text-diff.json` `outlineSame: true`: the tag and class sequence of `#top` and `#story` equals the source at every width. |
| AC4 desktop and mobile layout | `geometry-live-vs-local.json`: 18 of 18 selectors identical (box relative to the section top, display, position, font, color, background, padding, margin) at 390, 768, 1024 and 1440, `differences: 0`. Shots `hero-<w>.png` and `story-<w>.png` reviewed by eye against `desktop-1440x900-full.png` and `mobile-390x844-full.png`. |
| AC5 scope | `git diff --stat origin/main` lists the files in this document plus `layout.test.js`, `scripts/verify/project.mjs`, `layout-hooks.md` and one flow name in `AGENTS.md`; `package.json` and `package-lock.json` untouched; source and reference clones unmodified; no deployment. |

## Differences found

- Whitespace between elements: the source pretty-prints it, Vue's compiler condenses it. `textContent` differs only in
  whitespace (the compare script therefore checks rendered `innerText` and the whitespace-free character string); box
  geometry is identical, so nothing is visible.
- The first rail link is not underlined in the build (live's script sets `aria-current` on load): PVUE-11.
- Page-level y offsets stay unequal until PVUE-8 and PVUE-9 fill Work to Toolbelt; the compare measures relative to
  `#top` and `#story`.
- `flow layout` counted `header` elements; the experience card's `header.experience-head` (as on live) made that 2, so
  the check now counts `header.mobile-header`. Nothing else in the flow changed.

## Re-running

    npm run verify -- up --label pvue-7
    npm run verify -- flow hero-story --width 390,768,1024,1440
    node docs/migration/capture/hero-story-compare.mjs
    npm run verify -- down
