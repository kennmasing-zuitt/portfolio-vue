# Content inventory (PVUE-2)

Source: the live page https://kenneth.masings.com/ as rendered by headless Chrome on 2026-12-18 (`capture/probe-results.json`),
cross-read against source `site/index.html` at `632236d` (byte-identical to live, see `reference-snapshot.md`).
Copy is quoted verbatim; do not rephrase, add or drop claims. Screenshots: `screenshots/`.

## Counts from the live DOM (AC2)

| Item | Count |
| --- | --- |
| Page landmarks with an id: section#top (hero), section#story, section#work, section#how-i-work, section#toolbelt, footer#contact | 6 |
| Plus main#main wrapping story, work, how-i-work, toolbelt (skip-link target) | 1 |
| Section nav links (Story, Work, How I work, Toolbelt, Contact) | 5 |
| Project cards (article.project): 1 featured, 2 in progress, 3 client & early | 6 |
| Videos (one per card except Agentic Loop, which is an image) | 5 |
| Story timeline items | 5 |
| Workflow nodes (desktop SVG) / steps (mobile list) | 11 / 11 |
| Toolbelt tiles in 4 groups | 24 |
| All `a[href]` | 50 |
| Links with target=_blank | 26 |
| mailto links | 3 |
| `img` elements | 45 |

## Page structure, in DOM order

1. Skip link: "Skip to content" `href="#main"` (fixed, off-screen until focused; at focus it sits at top 8 / left 8, 153x50).
2. Mobile header (`header.mobile-header.mode-deep`): brand link "Kenneth Masing" `#top`, button `#menu-toggle` (☰, aria-label "Open navigation menu", aria-controls `mobile-menu`, aria-expanded false).
3. Mobile menu dialog (`dialog#mobile-menu`): see Navigation.
4. Hero (`section#top.hero.mode-deep.blueprint`, aria-labelledby `hero-heading`).
5. `div.body-layout`: left rail (`aside.rail`) + `main#main` with story, work, how-i-work, toolbelt.
6. Footer (`footer#contact.footer.mode-deep.blueprint`, aria-labelledby `contact-heading`).

## Hero (`#top`)

- Top bar (desktop only): brand "Kenneth Masing" (`#top`); nav "Primary navigation": Story, Work, How I work, Toolbelt, Contact; button-styled link "Resume" (`cv.pdf`, new tab).
- `h1#hero-heading.hollow`: "I drew" / "buildings." (line break after "I drew").
- Statement: "Now I build **SOFTWARE**" (SOFTWARE in the pixel display face).
- Label: "Licensed architect turned full-stack & AI engineer", then "5+ yrs shipping production software".
- Primary link "Resume" (`cv.pdf`, new tab) in the hero body.
- Title block (`dl`): Drawn "2015 · PRC"; Built "2026 · TS + AI"; Sheet "01 / 05"; Location "Metro Manila, PH" / "UTC+8 · Remote / Hybrid".
- Decorative: `.blueprint-grid`, `.dimension` (aria-hidden); chibi sprite as `h1::after` at min-width 1024px only.

## Story (`#story`, h2 "Story")

Timeline (`ol.timeline`, in order):

| Year | Heading | Detail |
| --- | --- | --- |
| 2013 | BS Architecture, UST | Top of class |
| 2015 | Licensed architect | PRC |
| 2019 | Zuitt bootcamp | Full-stack |
| 2021 | Theoria Medical | Developer to tech lead |
| 2026 | Masing’s + Agentic Loop | Platform + AI agents |

(The 2026 heading uses a typographic apostrophe, U+2019.)

Experience article (`aria-labelledby="experience-theoria"`):

- Label: "Experience · 2021 – 2025"; h3 "Theoria Medical"; "Developer to tech lead · ChartEasy, a clinical charting web app".
- Led: "A team of 5 full-stack developers." / "Sprint planning with the technical project manager: upcoming features, ticket requirements, assignments and progress." / "Guidance on an ICD-10 code cache: LLM suggestions are stored, so repeat lookups skip the model call."
- Shipped: "wRVU metrics for 500+ providers at 100+ US facilities: each sees their patient encounters and the wRVU that sets their pay." / "Provider clinical dashboard: the day's schedule, encounters and chronic care encounters by status."
- Ran: "Production release at the end of every 2-week sprint." / "On-call for production outages."

## Work (`#work`, h2 "Selected work", meta "98 ticketed PRs shipped")

Card order is the DOM order. Group labels (`p.label.work-group`) sit between the featured card and each row.

| # | Layout / group | Meta | Title | Description | Delivery | Chips | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | featured (full-width) | _01   2026 – now | Masing's Business Platform | Staff app, GraphQL API and booking site, deployed per client with one command. | 6 DAYSPOS MVP to production | Next.js, GraphQL, Terraform | Live in 3 branches |
| 2 | row of two under "In progress" | _02   2026 | Agentic Loop | An AI software factory: Slack request in, reviewed pull request out, with a human approval at each gate. Private repo. |  | LangGraph, Claude API, Postgres | In progress |
| 3 | row of two under "In progress" | _03   2026 | Hollow Hall | Event booking app with events, VIP tickets, checkout and an admin area. Runs on demo data until the Express API ships. |  | Vue.js, Express, TypeScript | Build ongoing |
| 4 | row of three under "Client & early work" | _04   2026 | Kisetsu Spa | Client site built from the owner's Figma design. |  | HTML, CSS, Figma | Live |
| 5 | row of three under "Client & early work" | _05   2026 | Hiraya | Booking site for a made-up Philippine airline. |  | HTML, CSS, Bootstrap 5 | Live |
| 6 | row of three under "Client & early work" | _06   2019 | AltMobility | Static site for a Filipino commuter advocacy group. |  | HTML, Sass, Bootstrap | Live |

Card media:

| # | Card | Media |
| --- | --- | --- |
| 1 | Masing's Business Platform | video staging-hub.mp4 + poster staging-hub-poster.jpg (560x364; autoplay, muted, loop, playsinline; preload=metadata; aria-hidden=true) |
| 2 | Agentic Loop | img agentic-loop-diagram.webp alt="Agentic Loop multi-agent architecture diagram" (1600x1000, loading=lazy) |
| 3 | Hollow Hall | video hollow-hall.mp4 + poster hollow-hall-poster.jpg (560x364; autoplay, muted, loop, playsinline; preload=metadata; aria-hidden=true) |
| 4 | Kisetsu Spa | video kisetsu-spa.mp4 + poster kisetsu-spa-poster.jpg (560x364; autoplay, muted, loop, playsinline; preload=metadata; aria-hidden=true) |
| 5 | Hiraya | video hiraya.mp4 + poster hiraya-poster.jpg (560x307; autoplay, muted, loop, playsinline; preload=metadata; aria-hidden=true) |
| 6 | AltMobility | video altmobility.mp4 + poster altmobility-poster.jpg (560x364; autoplay, muted, loop, playsinline; preload=metadata; aria-hidden=true) |

Card links (all `target="_blank" rel="noopener"`, 24x24 icon tile; the tile's accessible name is its `aria-label`):

| # | Card | aria-label | href | icon |
| --- | --- | --- | --- | --- |
| 1 | Masing's Business Platform | Inspect demo (login on request): Masing's Business Platform | https://staging-hub.masings.com/ | assets/icons/ms-open-in-new.svg |
| 2 | Agentic Loop | Full diagram: Agentic Loop | assets/media/agentic-loop-diagram-full.png | assets/icons/ms-open-in-new.svg |
| 3 | Hollow Hall | Figma design: Hollow Hall | https://www.figma.com/design/Slqy7eXUPG4SayBfH5s7z7 | assets/icons/figma.svg |
| 3 | Hollow Hall | Inspect demo: Hollow Hall | https://hollowhall.masings.com/ | assets/icons/ms-open-in-new.svg |
| 3 | Hollow Hall | Client source code: Hollow Hall | https://github.com/kennmasing-zuitt/hollow-hall-client | assets/icons/ms-code.svg |
| 3 | Hollow Hall | Server source code: Hollow Hall | https://github.com/kennmasing-zuitt/event-booking-system-server | assets/icons/ms-dns.svg |
| 4 | Kisetsu Spa | Inspect demo: Kisetsu Spa | https://kisetsuspa.masings.com/ | assets/icons/ms-open-in-new.svg |
| 4 | Kisetsu Spa | Source code: Kisetsu Spa | https://github.com/kennmasing-zuitt/kisetsuspa-web | assets/icons/ms-code.svg |
| 5 | Hiraya | Figma design: Hiraya | https://www.figma.com/design/rdM885pLqrH995q4N2ArD2 | assets/icons/figma.svg |
| 5 | Hiraya | Inspect demo: Hiraya | https://airline-booking-system.masings.com/ | assets/icons/ms-open-in-new.svg |
| 5 | Hiraya | Source code: Hiraya | https://github.com/kennmasing-zuitt/airline-booking-system | assets/icons/ms-code.svg |
| 6 | AltMobility | Inspect demo: AltMobility | https://altmobility.masings.com/ | assets/icons/ms-open-in-new.svg |
| 6 | AltMobility | Source code: AltMobility | https://github.com/kennmasing-zuitt/b40-capstone1-revamp | assets/icons/ms-code.svg |

### Hidden and visible cards

No project card is hidden at any width probed. Computed `display` of the six cards in DOM order, then card widths (px) and left offsets:

| Viewport | display (cards 1-6) | width px (cards 1-6) | left offset |
| --- | --- | --- | --- |
| 390x844 | flex / flex / flex / flex / flex / flex | 350 / 350 / 350 / 350 / 350 / 350 | x20 x20 x20 x20 x20 x20 |
| 768x1024 | grid / flex / flex / flex / flex / flex | 688 / 332 / 332 / 213 / 213 / 213 | x40 x40 x396 x40 x277 x515 |
| 1023x800 | grid / flex / flex / flex / flex / flex | 943 / 460 / 460 / 298 / 298 / 298 | x40 x40 x524 x40 x362 x685 |
| 1024x800 | grid / flex / flex / flex / flex / flex | 680 / 328 / 328 / 330 / 330 / 330 | x312 x312 x664 x312 x662 x312 |
| 1440x900 | grid / flex / flex / flex / flex / flex | 960 / 468 / 468 / 304 / 304 / 304 | x400 x400 x892 x400 x728 x1056 |

Layout per probe: 390 stacks all six in one column (350px wide); 768 and 1023 give the featured card a row (grid), then two, then three
across; 1024 and 1440 have the rail: featured card, then two across, then two across plus one below (1024) or three across (1440). Re-check these against
the screenshots when building PVUE-8.

## How I work (`#how-i-work`, `section.how-i-work.mode-mid.blueprint`)

- Top: label "How I work", meta "Sheet 03 / 05" (meta hidden at 390).
- `h2#how-heading.hollow`: "AI does the legwork."
- Statement: "I make the **CALLS**".
- Desktop diagram: `svg.workflow-desktop` (viewBox 0 0 960 445, role img, title "Two lanes: human decisions and AI legwork", desc "Eleven steps from Slack request to handover. Human approval gates at plan, merge and deploy."). Two lanes "ME" and "AI"; eleven nodes; three phase brackets: PLAN "Scope before any code", BUILD "Code, then a second opinion", SHIP "Release and hand over".
- Mobile list: `ol.workflow-mobile` (aria-hidden) with phase headings Plan, Build, Ship. Same eleven steps:

| Step | Lane (desktop) | Mobile tag | Text | Node kind |
| --- | --- | --- | --- | --- |
| 01 | ME | ME | Message the AI in Slack | me (human) |
| 02 | AI | AI | AI opens the Jira ticket | ai |
| 03 | AI | AI | AI recaps the plan | ai |
| 04 | ME | ME | I approve | gate |
| 05 | AI | AI | AI codes + tests | ai |
| 06 | AI | AI | Second model reviews | ai |
| 07 | between the lanes (node y=177) | ME + AI | Merge on my approval | gate |
| 08 | between the lanes (node y=177) | ME + AI | Deploy on my go | gate |
| 09 | AI | AI | Documentation | ai |
| 10 | AI | AI | AI handover | ai |
| 11 | AI | LOOP | Repeat | loop |

- Screen-reader list (`ol.sr-only`, 11 items): the same steps, gate steps prefixed "Human approval: " (04, 07, 08).
- Stats (`.workflow-stats`): "98 Ticketed PRs", "3 Approval gates", "2 AI models".

## Toolbelt (`#toolbelt`, h2 "Toolbelt")

Four groups, 24 tiles. Each tile is `li > div.tech-tile > img[alt=""][width=48][height=48][loading=lazy]` + `span` name.

### Frontend (6)

| Order | Tool | Icon | Wordmark class |
| --- | --- | --- | --- |
| 1 | Next.js | assets/icons/nextjs-icon.svg |  |
| 2 | React | assets/icons/react.svg |  |
| 3 | Vue.js | assets/icons/vue.svg |  |
| 4 | TypeScript | assets/icons/typescript-icon.svg |  |
| 5 | Tailwind | assets/icons/tailwindcss-icon.svg |  |
| 6 | Figma | assets/icons/figma.svg |  |

### Backend & Data (6)

| Order | Tool | Icon | Wordmark class |
| --- | --- | --- | --- |
| 1 | Node.js | assets/icons/nodejs-icon.svg |  |
| 2 | Express | assets/icons/express.svg | yes |
| 3 | GraphQL | assets/icons/graphql.svg |  |
| 4 | REST | assets/icons/ms-api.svg |  |
| 5 | MongoDB | assets/icons/mongodb-icon.svg |  |
| 6 | PostgreSQL | assets/icons/postgresql.svg |  |

### Cloud & DevOps (6)

| Order | Tool | Icon | Wordmark class |
| --- | --- | --- | --- |
| 1 | DigitalOcean | assets/icons/digital-ocean.svg |  |
| 2 | GCP | assets/icons/google-cloud.svg |  |
| 3 | Terraform | assets/icons/terraform-icon.svg |  |
| 4 | Docker | assets/icons/docker-icon.svg |  |
| 5 | Nginx | assets/icons/nginx.svg | yes |
| 6 | GitHub Actions | assets/icons/github-actions.svg |  |

### AI & Automation (6)

| Order | Tool | Icon | Wordmark class |
| --- | --- | --- | --- |
| 1 | Python | assets/icons/python.svg |  |
| 2 | LangGraph | assets/icons/si-langgraph.svg |  |
| 3 | Claude | assets/icons/claude-icon.svg |  |
| 4 | Codex | assets/icons/openai-icon.svg |  |
| 5 | Slack | assets/icons/slack-icon.svg |  |
| 6 | Jira | assets/icons/jira.svg |  |

"DigitalOcean" is written `Digital<wbr />Ocean`.

## Contact (footer `#contact`)

- Label "Contact"; `h2#contact-heading.hollow` "Let's build."; "Open for Full-Stack, DevOps and AI-agent work."
- Actions: primary "Email me" (`mailto:kennethmasing@gmail.com`), "GitHub" (https://github.com/kennmasing-zuitt), "LinkedIn" (https://www.linkedin.com/in/kennmasing), "CV (PDF)" (`cv.pdf`). Last three open in a new tab.
- Title block (`dl`): Drawn by "K. M. Masing"; Sheet "05 / 05"; Updated "2026-12-01"; Scale "1 : 1"; Location "Metro Manila, PH" / "UTC+8 · Remote / Hybrid"; © "2026"; Drawings: Figma link (`aria-label="Figma design file (opens in a new tab)"`, text "FIGMA ↗"); Source: "GitHub ↗" (`aria-label="Portfolio source on GitHub (opens in a new tab)"`).
- Chibi sprite (lying) as `h2::after` at min-width 1640px only; not covered by the 1440 screenshots.

## Navigation anchors

Anchors are single-page hashes: `#top`, `#story`, `#work`, `#how-i-work`, `#toolbelt`, `#contact`, plus the skip link `#main`.
`html` has `scroll-behavior: smooth` (`auto` under reduced motion).

| Navigation (aria-label) | Where | Links in order |
| --- | --- | --- |
| Mobile navigation | Mobile dialog | #story \| 01Story; #work \| 02Work; #how-i-work \| 03How I work; #toolbelt \| 04Toolbelt; #contact \| 05Contact |
| Primary navigation | Hero top bar (desktop only) | #story \| Story; #work \| Work; #how-i-work \| How I work; #toolbelt \| Toolbelt; #contact \| Contact |
| Section navigation | Left rail (desktop only) | #story \| 01Story; #work \| 02Work; #how-i-work \| 03How I work; #toolbelt \| 04Toolbelt; #contact \| 05Contact |

Number prefixes "01".."05" appear in the mobile dialog and rail only (`span.nav-number`); the hero bar has text only.
Rail extras: name "Kenneth / Marvin / Masing" (link `#top`), "Full-stack & AI engineer", "Licensed architect, PRC 2015", status "Open for work",
coordinates "Metro Manila, PH / UTC+8 · Remote / Hybrid", primary "Let's build" (`#contact`), "Download CV (PDF)" (`cv.pdf`), "Elsewhere": GitHub, LinkedIn, Email.
Mobile dialog has the same role/status/CTA/CV/Elsewhere block (without the coordinates).

## Contact details, résumé, external links

- Email: `mailto:kennethmasing@gmail.com` (rail, mobile dialog, footer "Email me": 3 mailto links).
- GitHub profile: https://github.com/kennmasing-zuitt. LinkedIn: https://www.linkedin.com/in/kennmasing.
- Résumé: `cv.pdf` (10266 bytes, served from the site root), `target="_blank" rel="noopener"`, 5 links: mobile-dialog "Download CV (PDF)"; hero "Resume"; hero "Resume"; rail "Download CV (PDF)"; footer "CV (PDF)".
- Location text: "Metro Manila, PH" / "UTC+8 · Remote / Hybrid". Availability text: "Open for work" (rail, dialog), "Open for Full-Stack, DevOps and AI-agent work." (footer).

All 50 `a[href]` on the live page (order = DOM order):

| # | Zone | href | Text | aria-label | target | rel |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | other | #main | Skip to content |  |  |  |
| 2 | mobile-header | #top | Kenneth Masing |  |  |  |
| 3 | mobile-dialog | #story | 01Story |  |  |  |
| 4 | mobile-dialog | #work | 02Work |  |  |  |
| 5 | mobile-dialog | #how-i-work | 03How I work |  |  |  |
| 6 | mobile-dialog | #toolbelt | 04Toolbelt |  |  |  |
| 7 | mobile-dialog | #contact | 05Contact |  |  |  |
| 8 | mobile-dialog | #contact | Let's build |  |  |  |
| 9 | mobile-dialog | cv.pdf | Download CV (PDF) |  | _blank | noopener |
| 10 | mobile-dialog | https://github.com/kennmasing-zuitt | GitHub |  | _blank | noopener |
| 11 | mobile-dialog | https://www.linkedin.com/in/kennmasing | LinkedIn |  | _blank | noopener |
| 12 | mobile-dialog | mailto:kennethmasing@gmail.com | Email |  |  |  |
| 13 | hero | #top | Kenneth Masing |  |  |  |
| 14 | hero | #story | Story |  |  |  |
| 15 | hero | #work | Work |  |  |  |
| 16 | hero | #how-i-work | How I work |  |  |  |
| 17 | hero | #toolbelt | Toolbelt |  |  |  |
| 18 | hero | #contact | Contact |  |  |  |
| 19 | hero | cv.pdf | Resume |  | _blank | noopener |
| 20 | hero | cv.pdf | Resume |  | _blank | noopener |
| 21 | rail | #top | KennethMarvinMasing |  |  |  |
| 22 | rail | #story | 01Story |  |  |  |
| 23 | rail | #work | 02Work |  |  |  |
| 24 | rail | #how-i-work | 03How I work |  |  |  |
| 25 | rail | #toolbelt | 04Toolbelt |  |  |  |
| 26 | rail | #contact | 05Contact |  |  |  |
| 27 | rail | #contact | Let's build |  |  |  |
| 28 | rail | cv.pdf | Download CV (PDF) |  | _blank | noopener |
| 29 | rail | https://github.com/kennmasing-zuitt | GitHub |  | _blank | noopener |
| 30 | rail | https://www.linkedin.com/in/kennmasing | LinkedIn |  | _blank | noopener |
| 31 | rail | mailto:kennethmasing@gmail.com | Email |  |  |  |
| 32 | main | https://staging-hub.masings.com/ | (icon only) | Inspect demo (login on request): Masing's Business Platform | _blank | noopener |
| 33 | main | assets/media/agentic-loop-diagram-full.png | (icon only) | Full diagram: Agentic Loop | _blank | noopener |
| 34 | main | https://www.figma.com/design/Slqy7eXUPG4SayBfH5s7z7 | (icon only) | Figma design: Hollow Hall | _blank | noopener |
| 35 | main | https://hollowhall.masings.com/ | (icon only) | Inspect demo: Hollow Hall | _blank | noopener |
| 36 | main | https://github.com/kennmasing-zuitt/hollow-hall-client | (icon only) | Client source code: Hollow Hall | _blank | noopener |
| 37 | main | https://github.com/kennmasing-zuitt/event-booking-system-server | (icon only) | Server source code: Hollow Hall | _blank | noopener |
| 38 | main | https://kisetsuspa.masings.com/ | (icon only) | Inspect demo: Kisetsu Spa | _blank | noopener |
| 39 | main | https://github.com/kennmasing-zuitt/kisetsuspa-web | (icon only) | Source code: Kisetsu Spa | _blank | noopener |
| 40 | main | https://www.figma.com/design/rdM885pLqrH995q4N2ArD2 | (icon only) | Figma design: Hiraya | _blank | noopener |
| 41 | main | https://airline-booking-system.masings.com/ | (icon only) | Inspect demo: Hiraya | _blank | noopener |
| 42 | main | https://github.com/kennmasing-zuitt/airline-booking-system | (icon only) | Source code: Hiraya | _blank | noopener |
| 43 | main | https://altmobility.masings.com/ | (icon only) | Inspect demo: AltMobility | _blank | noopener |
| 44 | main | https://github.com/kennmasing-zuitt/b40-capstone1-revamp | (icon only) | Source code: AltMobility | _blank | noopener |
| 45 | footer | mailto:kennethmasing@gmail.com | Email me |  |  |  |
| 46 | footer | https://github.com/kennmasing-zuitt | GitHub |  | _blank | noopener |
| 47 | footer | https://www.linkedin.com/in/kennmasing | LinkedIn |  | _blank | noopener |
| 48 | footer | cv.pdf | CV (PDF) |  | _blank | noopener |
| 49 | footer | https://www.figma.com/design/vBz92oszjc6LmBYQ8lDVmv | FIGMA ↗ | Figma design file (opens in a new tab) | _blank | noopener |
| 50 | footer | https://github.com/kennmasing-zuitt/portfolio-revamp | GitHub ↗ | Portfolio source on GitHub (opens in a new tab) | _blank | noopener |

## Hidden states by breakpoint (computed style, AC2)

Probe: every element in `body` whose computed `display` is `none` or `visibility` is `hidden` (topmost element only; its children are not listed), at five widths.
Mobile dialog is `display:none` while closed at all widths.

| Viewport | Parent | Element | Reason | Text |
| --- | --- | --- | --- | --- |
| 390x844 | body | dialog#mobile-menu.mobile-menu | display:none | Kenneth Masing × Full-stack & AI engineer Licensed architect |
| 390x844 | section#top.hero.mode-deep.blueprint | div.hero-top | display:none | Kenneth Masing StoryWorkHow I workToolbeltContact Resume |
| 390x844 | div.hero-licence | div.dimension | display:none |  |
| 390x844 | div.body-layout | aside.rail | display:none | KennethMarvinMasing Full-stack & AI engineer Licensed archit |
| 390x844 | div.section-top | p.meta | display:none | 2 elements: 98 ticketed PRs shipped / Sheet 03 / 05 |
| 390x844 | div.delivery | span.label | display:none | POS MVP to production |
| 390x844 | section#how-i-work.how-i-work.mode-mid.blueprint | svg.workflow-desktop | display:none | Two lanes: human decisions and AI legwork Eleven steps from  |
| 390x844 | span.step-copy | span.label | display:none | 11 elements: ME / AI / ME + AI / LOOP |
| 768x1024 | body | dialog#mobile-menu.mobile-menu | display:none | Kenneth Masing × Full-stack & AI engineer Licensed architect |
| 768x1024 | section#top.hero.mode-deep.blueprint | div.hero-top | display:none | Kenneth Masing StoryWorkHow I workToolbeltContact Resume |
| 768x1024 | div.hero-licence | a.primary.label | display:none | Resume |
| 768x1024 | div.body-layout | aside.rail | display:none | KennethMarvinMasing Full-stack & AI engineer Licensed archit |
| 768x1024 | section#how-i-work.how-i-work.mode-mid.blueprint | div.workflow-lane-labels.label | display:none | MEAI |
| 768x1024 | section#how-i-work.how-i-work.mode-mid.blueprint | ol.workflow-mobile | display:none | Plan 01MEMessage the AI in Slack 02AIAI opens the Jira ticke |
| 1023x800 | body | dialog#mobile-menu.mobile-menu | display:none | Kenneth Masing × Full-stack & AI engineer Licensed architect |
| 1023x800 | section#top.hero.mode-deep.blueprint | div.hero-top | display:none | Kenneth Masing StoryWorkHow I workToolbeltContact Resume |
| 1023x800 | div.hero-licence | a.primary.label | display:none | Resume |
| 1023x800 | div.body-layout | aside.rail | display:none | KennethMarvinMasing Full-stack & AI engineer Licensed archit |
| 1023x800 | section#how-i-work.how-i-work.mode-mid.blueprint | div.workflow-lane-labels.label | display:none | MEAI |
| 1023x800 | section#how-i-work.how-i-work.mode-mid.blueprint | ol.workflow-mobile | display:none | Plan 01MEMessage the AI in Slack 02AIAI opens the Jira ticke |
| 1024x800 | body | header.mobile-header.mode-deep | display:none | Kenneth Masing ☰ |
| 1024x800 | body | dialog#mobile-menu.mobile-menu | display:none | Kenneth Masing × Full-stack & AI engineer Licensed architect |
| 1024x800 | div.hero-licence | a.primary.label | display:none | Resume |
| 1024x800 | section#how-i-work.how-i-work.mode-mid.blueprint | div.workflow-lane-labels.label | display:none | MEAI |
| 1024x800 | section#how-i-work.how-i-work.mode-mid.blueprint | ol.workflow-mobile | display:none | Plan 01MEMessage the AI in Slack 02AIAI opens the Jira ticke |
| 1440x900 | body | header.mobile-header.mode-deep | display:none | Kenneth Masing ☰ |
| 1440x900 | body | dialog#mobile-menu.mobile-menu | display:none | Kenneth Masing × Full-stack & AI engineer Licensed architect |
| 1440x900 | div.hero-licence | a.primary.label | display:none | Resume |
| 1440x900 | section#how-i-work.how-i-work.mode-mid.blueprint | div.workflow-lane-labels.label | display:none | MEAI |
| 1440x900 | section#how-i-work.how-i-work.mode-mid.blueprint | ol.workflow-mobile | display:none | Plan 01MEMessage the AI in Slack 02AIAI opens the Jira ticke |

Reading it:

- Below 1024px: the left rail and the desktop hero top bar are not shown; the mobile header and dialog take over. At 1024+ the mobile header is hidden and the rail shows.
- Hero "Resume" (in `.hero-licence`) is displayed at 390 only; at 768-1023 neither Resume link is displayed (the hero top bar is hidden), and at 1024+ the top-bar Resume is the visible one. CV stays reachable through the dialog and footer.
- Workflow: `svg.workflow-desktop` is hidden at 390 and the mobile list `ol.workflow-mobile` is hidden from 768 up; the ME/AI lane labels (`.workflow-lane-labels`) are hidden from 768 up. At 390 the "ME"/"AI" tags inside the mobile steps are hidden.
- 390 also hides the "98 ticketed PRs shipped" meta, "POS MVP to production" label, "Sheet 03 / 05" meta and the hero `.dimension` line.
- `ol.sr-only` is "display:block" at all widths (visually clipped, read by screen readers).
- No horizontal page overflow at any probed width.
