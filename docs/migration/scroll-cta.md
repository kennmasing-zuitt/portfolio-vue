# Scroll and CTA wiring (PVUE-11)

Wires the behavior of the live `site.js` lines 40-71 (`updateSection`, `docs/migration/behavior-checklist.md` sections 2
and 3): the active rail link and the rail "Let's build" button. Dialog and media behavior are PVUE-12 (`dialog-media.md`).

## What was wired

- `src/composables/useSectionNav.js`: `useSectionNav({ sections, footerCta })` returns `{ current, ctaHidden, update }`.
  `sections` and `footerCta` are getters over the template refs in `App.vue` (the `root` and `cta` the PVUE-6 to PVUE-9
  components already expose), so there is no `document.querySelector`. In `onMounted` it calls `update()` once,
  creates an `IntersectionObserver` (`rootMargin: "-10% 0px -55% 0px"`, `threshold: [0, 1]`) over the five targets
  (`story`, `work`, `how-i-work`, `toolbelt`, `#contact` footer) and adds a passive `scroll` listener with the existing
  `useEventListener`. The observer is disconnected and the listener removed when the component's scope ends. Nothing
  runs during setup.
- Rules, as on live: the active section is the last one whose `getBoundingClientRect().top <= innerHeight * 0.35`
  (Story by default); the rail CTA is hidden while the footer "Email me" rect satisfies `top < innerHeight && bottom > 0`.
  Pure helpers `activeSectionId` and `isFooterCtaVisible` are exported and unit tested.
- `App.vue` passes `current` and `ctaHidden` to `SideRail`, which already maps them to `aria-current="true"` on one link
  and `visibility: hidden` plus `tabindex="-1"` on the CTA. `SideRail.vue` and `SiteFooter.vue` are unchanged.
- Hash navigation is native, as on live: `html { scroll-padding-top: 84px }` below 1024px and `scroll-behavior: smooth`
  already come from `site.css` (equal to live per `src/styles.test.js`). No JS scrolling was added: direct loads of
  `/#id` landed on the right offset without it (measured, see below), so the contingency `scrollIntoView` was not needed.
- `src/test/setup.js` (Vitest `setupFiles`) gives jsdom an inert `IntersectionObserver`, which it does not have.

One difference from live in markup, not in behavior: live writes `tabIndex = 0` on the visible rail CTA; the port omits
the attribute (an anchor with an `href` has `tabIndex` 0 anyway), which is what `SideRail.vue` did since PVUE-6.

## Evidence

| Criterion | Evidence |
| --- | --- |
| AC1 section links and direct hash loads, header clearance | Flow `nav` at 390 and 1440: every id (`top` and the five anchors) by direct load, by `location.hash`, and (1440) by rail link click lands at its page top minus the scroll padding (84px below 1024px, 0 above), within 2px, clamped at the page ends; at 390 every target is below the 64px header. `geometry-live-vs-local.json`: the same rows measured on the source (live) and on the build are identical (`scrollY` and target top for all three ways in, at both widths). Shots `nav-hash-work-390.png` (heading under the sticky header), `nav-hash-contact-1440.png`. |
| AC2 `aria-current` like the reference | Unit tests: default Story, last-above-the-line wins, 1px boundaries around the line, exactly one link, the top bar and dialog links never get it. Flow `nav`: at each section top 100px from the viewport top, at the 6px pair around Work and at the page bottom exactly one rail link has it and it equals the algorithm's answer; `geometry-live-vs-local.json` rows `current ...` equal the source's (1440: Story at 800, Work 1622, How I work 3435, Toolbelt 4335; 1413 Work and 1401 Story; Toolbelt at the bottom, 5058, because Contact is 340px down, checklist S4 to S6). Also stays correct after a 1440 to 390 to 1440 resize. Shot `nav-rail-work-1440.png` next to `live-rail-work-1440.png` and `../desktop-1440x900-rail-work.png`. |
| AC3 rail CTA hidden and out of keyboard order | Unit tests: hidden state sets `visibility: hidden` and `tabindex="-1"`, leaving restores both, the footer CTA is untouched, edges (`top === innerHeight`, `bottom === 0`) count as not visible. Flow `nav`: sweep of every 100px (and the bottom) at both widths: hidden exactly when the footer CTA intersects the viewport; hidden means computed `visibility: hidden`, `tabIndex -1`, `.focus()` does not take focus, footer CTA `tabIndex 0`; visible means the reverse. At 1440 the hidden steps are 5000 and 5058, as in checklist F1. The sweep rows equal the source's. Shot `nav-footer-cta-1440.png` next to `live-footer-cta-1440.png` and `../desktop-1440x900-footer-cta.png`. |
| AC4 lifecycle and tests | `useSectionNav.test.js`: nothing registered before mount; after mount one observer with the live options over five targets in order and one passive scroll listener; scroll and observer callback both update; after unmount `disconnect` ran once, `removeEventListener("scroll", sameHandler, sameOptions)` ran and a later scroll event does no work. `shell.hygiene.test.js`: no `document.querySelector` in `App.vue` or the composable. Changing `LINE_RATIO` made the tests fail (mutation check). |
| AC5 scope | Only the files listed in the PR; no CSS, dependency, `public/` or token change; source and reference clones report a clean `git status`; nothing deployed. |

Files: `flow-nav.json`, `geometry-live-vs-local.json`, `*.png` in `screenshots/pvue-11/`.

## Known gaps

- jsdom has no layout, so the unit tests mock rects; real offsets are proven by the flow and the live comparison.
- Contact never becomes current on a 1440x900 viewport (live checklist S6). The port keeps that; it is not a bug fix target.
- The rail is `display: none` below 1024px, so the CTA focus checks only run at 1440; the 390 sweep still checks the
  attribute state.

## Re-running

    npm run verify -- up --label pvue-11
    npm run verify -- flow nav --width 390,1440
    node docs/migration/capture/nav-compare.mjs
    npm run verify -- down
