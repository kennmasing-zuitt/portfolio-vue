# Shared layout: hooks and split (PVUE-6)

Markup for the mobile header, mobile dialog, hero top bar, side rail and footer, copied verbatim from the live page
(`site/index.html` lines 41-250 and 1238-1321 of `portfolio-revamp`). No CSS changed (`src/styles.test.js` still proves
`site.css` and `tokens.css` equal live). The layout components hold no behavior of their own: the toggle does not open
the dialog; `App.vue` wires it with `useMobileMenu` (PVUE-12, see `dialog-media.md`). `aria-current` and the rail CTA state are driven from `App.vue` through the props below
(PVUE-11, see `scroll-cta.md`).

## DOM order

skip link, `header.mobile-header`, `dialog#mobile-menu`, `section#top.hero`, `div.body-layout` (`aside.rail`,
`main#main` with the four placeholders), `footer#contact`. `#top` is the hero section, as on live.

## Components (`src/layout/`)

| Component | Hooks for later tickets |
| --- | --- |
| `MobileHeader.vue` | prop `expanded` (Boolean, default false) drives `aria-expanded`; emits `toggle` on click; exposes `toggleButton`; `App.vue` passes `expanded` from `useMobileMenu` (PVUE-12) |
| `MobileMenu.vue` | exposes `dialog`, `closeButton`, and `links()` (function returning every anchor in the dialog, in DOM order); emits nothing; `useMobileMenu` attaches the dialog behavior (PVUE-12) |
| `SideRail.vue` | prop `current` (section id or null) sets `aria-current="true"` on that rail link only; prop `ctaHidden` sets `visibility:hidden` and `tabindex=-1` on "Let's build"; exposes `root`, `links` (rail section links), `cta` (PVUE-11) |
| `SiteFooter.vue` | exposes `root` and `cta` (the "Email me" link, the element the rail CTA watches) (PVUE-11) |
| `HeroSection.vue`, `TopBar.vue` | expose `root` |
| `WorkSection.vue` | exposes `root` and `videos()` (every `<video>` in DOM order, 5); prop `posterOnly` (Boolean, default false) renders live's reduced-motion end state (no `autoplay`, `data-src` instead of `src`); `ProjectMedia.vue` exposes `video` (PVUE-8); `App.vue` passes `posterOnly` from `useReducedMotionVideos` and the hook reads `videos()` (PVUE-12) |

Defaults reproduce the live pre-script state: no `aria-current`, CTA visible. `App.vue` now passes `current` and
`ctaHidden` from `useSectionNav` (PVUE-11). `src/shell/siteLinks.js` is the one source
for the five section links, the CV, email, GitHub, LinkedIn, Figma and source links, and the social icons, so the rail,
dialog, top bar and footer cannot drift.

## Hero split

`HeroSection.vue` is complete since PVUE-7: top bar, `h1#hero-heading`, statement, licence block with the second Resume
link, and the title block (`HeroTitleBlock.vue`, data in `src/content/hero.js`). `cv.pdf` now appears 5 times (dialog, top
bar, hero licence block, rail, footer), as on live. See `hero-story.md`.

## Evidence

`screenshots/pvue-6/`: `flow-layout.json` (flow `layout` at 390, 1024, 1280, 1600: breakpoint visibility, landmarks,
labels, every `#href` has a target, no overflow, dialog opened at 390) and the shots. `layout-menu-open-390-390.png` was
compared by eye with `screenshots/mobile-390x844-menu-open.png`: same content and placement.
`geometry-live-vs-local.json` compares width, height, display, position, font, colors and padding of `.rail`,
`.rail nav a`, `.rail-name`, `.rail .primary`, `.hero-top`, `.hero-top nav`, `.mobile-header`, `.footer`, `.footer-copy`,
`.footer .title-block`, `.footer-actions` at the four widths, between the read-only source served locally and the
production build. Everything matches except two expected differences:

- `.rail` height (live 4403 to 5530, local 900): live's rail stretches to the full page; the Story, Work, How I work and
  Toolbelt bodies arrived with PVUE-7 to PVUE-9 (this measurement was taken before them).
- First rail link color (live `rgb(20, 48, 79)`, local `rgb(79, 100, 120)`): live's script marks the first link
  `aria-current` on load. Closed by PVUE-11 (`scroll-cta.md`): Story is current at mount.

Rail stickiness, the footer position and the footer sprite at >= 1640px need real section heights; they are compared in
PVUE-14.
