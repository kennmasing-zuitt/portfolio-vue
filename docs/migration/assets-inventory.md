# Assets inventory (PVUE-2)

Source of every row: `https://github.com/kennmasing-zuitt/portfolio-revamp` at `632236d` `site/`, byte-identical to the live
deployment on 2026-12-18 (see `reference-snapshot.md`). Hashes below are sha256 prefixes; the full
hashes are in `reference-snapshot.json`.

## CSS tokens (AC3)

`assets/css/tokens.css` (103 lines). Header comment: "Plain CSS export of docs/design/theme.css and theme-modes.css."
90 custom properties: 70 in `:root`, 10 in `.mode-deep`, 10 in `.mode-mid`.

### `:root` (70)

| Property | Value |
| --- | --- |
| `--color-primary` | `#f2d378` |
| `--color-on-primary` | `#14304f` |
| `--color-secondary` | `#706993` |
| `--color-secondary-text` | `#5a547d` |
| `--color-on-secondary` | `#f6f9fc` |
| `--color-tertiary` | `#2e4c46` |
| `--color-on-tertiary` | `#f6f9fc` |
| `--color-background` | `#e9eff5` |
| `--color-surface` | `#f6f9fc` |
| `--color-tile` | `#ffffff` |
| `--color-ink` | `#14304f` |
| `--color-text` | `#14304f` |
| `--color-text-muted` | `#4f6478` |
| `--color-shadow` | `#706993` |
| `--color-grid` | `#9db8d6` |
| `--color-deep` | `#173b6c` |
| `--color-mid` | `#2c5a93` |
| `--color-error` | `#a6382b` |
| `--font-display` | `"Gloock"` |
| `--font-display-section` | `"Gloock"` |
| `--font-display-digital` | `"Silkscreen"` |
| `--font-headline` | `"Gloock"` |
| `--font-title` | `"Instrument Sans"` |
| `--font-body-md` | `"Instrument Sans"` |
| `--font-body-sm` | `"Instrument Sans"` |
| `--font-label` | `"Instrument Sans"` |
| `--font-data-lg` | `"JetBrains Mono"` |
| `--font-data-md` | `"JetBrains Mono"` |
| `--text-display` | `15.625rem` |
| `--text-display-section` | `5.75rem` |
| `--text-display-digital` | `6.5rem` |
| `--text-headline` | `2.5rem` |
| `--text-title` | `1.25rem` |
| `--text-body-md` | `1rem` |
| `--text-body-sm` | `0.875rem` |
| `--text-label` | `0.75rem` |
| `--text-data-lg` | `2.5rem` |
| `--text-data-md` | `0.875rem` |
| `--tracking-display-digital` | `0.02em` |
| `--tracking-label` | `0.24em` |
| `--tracking-data-lg` | `-0.01em` |
| `--font-weight-display` | `400` |
| `--font-weight-display-section` | `400` |
| `--font-weight-display-digital` | `400` |
| `--font-weight-headline` | `400` |
| `--font-weight-title` | `600` |
| `--font-weight-body-md` | `400` |
| `--font-weight-body-sm` | `400` |
| `--font-weight-label` | `700` |
| `--font-weight-data-lg` | `400` |
| `--font-weight-data-md` | `400` |
| `--radius-none` | `0px` |
| `--radius-sm` | `6px` |
| `--radius-md` | `12px` |
| `--radius-full` | `9999px` |
| `--spacing-hairline` | `1px` |
| `--spacing-xs` | `4px` |
| `--spacing-sm` | `8px` |
| `--spacing-md` | `16px` |
| `--spacing-lg` | `24px` |
| `--spacing-xl` | `40px` |
| `--spacing-xxl` | `64px` |
| `--spacing-module` | `120px` |
| `--spacing-gutter` | `24px` |
| `--spacing-margin-desktop` | `80px` |
| `--spacing-margin-mobile` | `20px` |
| `--spacing-rail` | `320px` |
| `--spacing-shadow-sm` | `4px` |
| `--spacing-shadow-md` | `6px` |
| `--spacing-shadow-lg` | `10px` |

### Colour modes (override `:root` values on a band)

`.mode-deep` is applied to the mobile header, the hero and the footer; `.mode-mid` to the How I work section.
The default (Sheet) mode is the page background.

| Selector | Property | Value | Sheet (:root) value |
| --- | --- | --- | --- |
| `.mode-deep` | `--color-background` | `#173b6c` | `#e9eff5` |
| `.mode-deep` | `--color-surface` | `#1f4a82` | `#f6f9fc` |
| `.mode-deep` | `--color-tile` | `#f6f9fc` | `#ffffff` |
| `.mode-deep` | `--color-text` | `#f3f6fa` | `#14304f` |
| `.mode-deep` | `--color-text-muted` | `#b9cbe0` | `#4f6478` |
| `.mode-deep` | `--color-secondary-text` | `#d2cdf0` | `#5a547d` |
| `.mode-deep` | `--color-tertiary` | `#7fd1c0` | `#2e4c46` |
| `.mode-deep` | `--color-shadow` | `#9c95c4` | `#706993` |
| `.mode-deep` | `--color-grid` | `#4c77ac` | `#9db8d6` |
| `.mode-deep` | `--color-error` | `#ffa08f` | `#a6382b` |
| `.mode-mid` | `--color-background` | `#2c5a93` | `#e9eff5` |
| `.mode-mid` | `--color-surface` | `#30609c` | `#f6f9fc` |
| `.mode-mid` | `--color-tile` | `#f6f9fc` | `#ffffff` |
| `.mode-mid` | `--color-text` | `#f3f6fa` | `#14304f` |
| `.mode-mid` | `--color-text-muted` | `#d6e2f0` | `#4f6478` |
| `.mode-mid` | `--color-secondary-text` | `#e4e0f7` | `#5a547d` |
| `.mode-mid` | `--color-tertiary` | `#a8e8da` | `#2e4c46` |
| `.mode-mid` | `--color-shadow` | `#b3ade0` | `#706993` |
| `.mode-mid` | `--color-grid` | `#6e94c4` | `#9db8d6` |
| `.mode-mid` | `--color-error` | `#ffd2ca` | `#a6382b` |

## Fonts

Loaded from Google Fonts by one `<link>` in `index.html` (preconnect to fonts.googleapis.com and fonts.gstatic.com):

`https://fonts.googleapis.com/css2?family=Gloock&family=Instrument+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400&family=Silkscreen&display=swap`

| Family | Weights loaded | Used for (tokens) |
| --- | --- | --- |
| Gloock | 400 | --font-display, --font-display-section, --font-headline |
| Instrument Sans | 400, 600, 700 | --font-title, --font-body-md, --font-body-sm, --font-label |
| JetBrains Mono | 400 | --font-data-lg, --font-data-md |
| Silkscreen | 400 | --font-display-digital (the "SOFTWARE", "CALLS", "6 DAYS" pixel type) |

The live page reported these faces as loaded in headless Chrome (rest of the `@font-face` unicode-range subsets stay
`unloaded` because no text needs them): `Gloock 400 normal`, `Instrument Sans 400 normal`, `Instrument Sans 600 normal`, `Instrument Sans 700 normal`, `JetBrains Mono 400 normal`, `Silkscreen 400 normal`.

## SVG icons (31 files in `assets/icons`)

| File | Bytes | sha256 | References |
| --- | --- | --- | --- |
| claude-icon.svg | 2031 | `1c5ccdefc3928a0c` | 1 (index.html) |
| digital-ocean.svg | 636 | `a87cf29628a84928` | 1 (index.html) |
| docker-icon.svg | 797 | `d90e0e6bb208ee67` | 1 (index.html) |
| express.svg | 3624 | `935f6f4c7997fbc3` | 1 (index.html) |
| figma.svg | 580 | `6876f8b8564ceed4` | 4 (index.html) |
| github-actions.svg | 3087 | `8e3f23f6590d483e` | 1 (index.html) |
| google-cloud.svg | 1069 | `df2447dbd87c8ee1` | 1 (index.html) |
| graphql.svg | 1651 | `69052c21c846ac30` | 1 (index.html) |
| jira.svg | 1017 | `144537bd8fc190c1` | 1 (index.html) |
| lucide-mail.svg | 292 | `8e17ab332ba908f8` | 2 (index.html) |
| mongodb-icon.svg | 569 | `01f1b126625419da` | 1 (index.html) |
| ms-api.svg | 349 | `0e96833cca7062b4` | 1 (index.html) |
| ms-code.svg | 207 | `1a404e17e626794c` | 4 (index.html) |
| ms-dns.svg | 487 | `b33fdbf7ead925b3` | 1 (index.html) |
| ms-open-in-new.svg | 255 | `b3bb33757e1603f6` | 6 (index.html) |
| nextjs-icon.svg | 879 | `98a4a0734c3fe076` | 1 (index.html) |
| nginx.svg | 814 | `edee937372ed8f86` | 1 (index.html) |
| nodejs-icon.svg | 1577 | `2e8c966794c8d3a0` | 1 (index.html) |
| openai-icon.svg | 1589 | `8e55feee1a12e932` | 1 (index.html) |
| postgresql.svg | 6739 | `61a08d8fc5517fa5` | 1 (index.html) |
| python.svg | 1316 | `11e3d0ab130fb16a` | 1 (index.html) |
| react.svg | 3695 | `f76f0d5f4ac4492d` | 1 (index.html) |
| si-github.svg | 839 | `0d6fb273bf5a6b15` | 2 (index.html) |
| si-langgraph.svg | 220 | `0e0478096828113f` | 1 (index.html) |
| si-linkedin.svg | 541 | `80babb27157e6457` | 2 (index.html) |
| slack-icon.svg | 1252 | `322a8feca7856681` | 1 (index.html) |
| tailwindcss-icon.svg | 778 | `e50a88461be0b8ac` | 1 (index.html) |
| terraform-icon.svg | 334 | `09c2562f6ff860c5` | 1 (index.html) |
| typescript-icon.svg | 1143 | `b5809eb8a22edf54` | 1 (index.html) |
| vitest.svg | 1112 | `7473ea4ce3783376` | 0 (not referenced by index.html or site.css) |
| vue.svg | 326 | `8e8238eb23b0ddca` | 1 (index.html) |

Plus `favicon.svg` (318 bytes, `1957902acc3405ba`). Icons are `<img alt="">` (decorative; the accessible
name is on the parent link or the label beside it) at 24x24 (link tiles, social links), 48x48 (toolbelt) and 16x16 (footer Figma).
Two toolbelt icons carry `class="wordmark"` (express.svg, nginx.svg).

## Images, video and poster pairs

### MP4 + poster pairs (5; each `<video autoplay muted loop playsinline preload="metadata" aria-hidden="true">`)

| Project | MP4 | MP4 bytes | MP4 sha256 | Stream | Poster | Poster bytes | Poster px | video width x height attrs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Masing's Business Platform | staging-hub.mp4 | 127267 | `28c6103663103158` | h264 560x364 @10/1, 36.0s, no audio | staging-hub-poster.jpg | 44291 | 560x364 | 560x364 |
| Hollow Hall | hollow-hall.mp4 | 355619 | `e4a2b91f662f16e7` | h264 560x364 @10/1, 11.2s, no audio | hollow-hall-poster.jpg | 42129 | 560x364 | 560x364 |
| Kisetsu Spa | kisetsu-spa.mp4 | 130279 | `1d2afebead4de939` | h264 560x364 @10/1, 4.6s, no audio | kisetsu-spa-poster.jpg | 73916 | 560x364 | 560x364 |
| Hiraya | hiraya.mp4 | 168200 | `619e4f0e873041b7` | h264 560x306 @10/1, 7.2s, no audio | hiraya-poster.jpg | 38006 | 560x307 | 560x307 |
| AltMobility | altmobility.mp4 | 194324 | `388505b7a338ab6e` | h264 560x364 @10/1, 7.2s, no audio | altmobility-poster.jpg | 40630 | 560x364 | 560x364 |

### Other media

| File | Bytes | sha256 | px | Use |
| --- | --- | --- | --- | --- |
| agentic-loop-diagram.webp | 67328 | `d8407cab6dd0ce36` | 1600x1000 | Agentic Loop card image (lazy, alt text in content-inventory) |
| agentic-loop-diagram-full.png | 224852 | `99ed1a8656d7cc85` | 2400x1500 | Link target of the Agentic Loop card (opens in new tab) |
| og-image.jpg | 152265 | `d55cba271a2e859b` | 1200x630 | og:image |
| kenneth-chibi.png | 3687 | `869e45cb22049baa` | 83x148 | CSS background of hero h1::after, min-width 1024px (site.css:2147) |
| kenneth-chibi-lying.png | 2984 | `525832672d8cf7cc` | 122x77 | CSS background of footer h2::after, min-width 1640px (site.css:2168) |

## Other files

| File | Bytes | sha256 | Note |
| --- | --- | --- | --- |
| apple-touch-icon.png | 2557 | `f9e9e034cf63ad3f` | `<link rel="apple-touch-icon" href="apple-touch-icon.png">` |
| favicon.svg | 318 | `1957902acc3405ba` | `<link rel="icon" href="favicon.svg" type="image/svg+xml">` |
| cv.pdf | 10266 | `ac8a593bc5082b36` | Resume/CV; every link to it uses target="_blank" rel="noopener" |
| CNAME | 20 |  | `kenneth.masings.com`: deployment file of the source repo, do NOT copy |
| .github/workflows/pages.yml (source repo root) | 715 |  | Source GitHub Pages deploy workflow, do NOT copy (no deployment in this repo) |

## Metadata (live `<head>`)

| Item | Value |
| --- | --- |
| html lang | en |
| title | Kenneth Masing: Full-Stack & AI Engineer |
| meta description | Licensed architect turned full-stack and AI engineer. Business platforms, thoughtful interfaces and AI-agent workflows with human approval at every gate. |
| meta theme-color | #173B6C |
| canonical | https://kenneth.masings.com/ |
| og:type | website |
| og:title | Kenneth Masing: Full-Stack & AI Engineer |
| og:description | I drew buildings. Now I build software. Explore business platforms, interfaces and human-led AI workflows. |
| og:url | https://kenneth.masings.com/ |
| og:image | https://kenneth.masings.com/assets/media/og-image.jpg |
| twitter:card | summary_large_image |
| viewport | width=device-width, initial-scale=1 |
| icon | favicon.svg |
| apple-touch-icon | apple-touch-icon.png |
| stylesheets (in order) | `https://fonts.googleapis.com/css2?family=Gloock&family=Instrument+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400&family=Silkscreen&display=swap`, `assets/css/tokens.css`, `assets/css/site.css` |
| script | `assets/js/site.js (defer)` |

`og:image` is the `1200x630` JPEG above. There is no `og:site_name`, `twitter:image`, manifest or robots meta.

## Live vs source main (AC3)

| Check | Result |
| --- | --- |
| Files compared | 54 (every file under site/) |
| Identical (HTTP 200, same size and sha256) | 54 |
| Differing | none |
| Compared at | 2026-12-18T11:14:22.473Z |
| Source commit | 632236db4d7e55368797aa28e3fbf147753674a8 |

Per-file table: `reference-snapshot.md`. Raw result: `capture/live-vs-source.json`.
