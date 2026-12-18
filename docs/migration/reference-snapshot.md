# Reference snapshot (PVUE-2)

Captured 2026-12-18T11:14:22.473Z (UTC). Live is the authority; the source repository is only a reference.

## Source commit (AC1)

| Item | Value |
| --- | --- |
| Repository | https://github.com/kennmasing-zuitt/portfolio-revamp.git |
| Branch | main |
| HEAD (local clone) | `632236db4d7e55368797aa28e3fbf147753674a8` |
| origin/main (local ref) | `632236db4d7e55368797aa28e3fbf147753674a8` |
| Remote main tip (`git ls-remote`, checked at capture) | `632236db4d7e55368797aa28e3fbf147753674a8` |
| Commit date | 2026-12-04T11:44:01+08:00 |
| Subject | Merge pull request #16 from kennmasing-zuitt/fix/cv-hollow-hall |
| Working tree | clean (`git status --porcelain` empty) |
| Reference Vue repo (read-only) | `portfolio-vue-reference` main `4640bda03ffc3d40b89304bb692629150a345055` |

## Live vs source main (AC3)

Compared with `capture/compare.mjs` (full result in `capture/live-vs-source.json`): every file under the
source `site/` was fetched from https://kenneth.masings.com and compared by size and sha256.

Result: **54 of 54 files identical; differing: none**. All requests returned HTTP 200.
So, at the capture time, the live deployment equals source `main` at the commit above. If they ever differ
in the future, the live version stays the reference (RULES.md) and the difference is documented here.

| File (relative to site/) | Bytes | sha256 (live = source) |
| --- | --- | --- |
| CNAME | 20 | `dacf202d3af3afcb05bd7108465223f1c6c255c10c6b7e25df13fb027e38bd77` |
| apple-touch-icon.png | 2557 | `f9e9e034cf63ad3fb919d428329600203b9139c9716b2c030bb751d09c8bf0e8` |
| assets/css/site.css | 41940 | `99e9476bbd0f856c67ee88a1c19d798de07a833899e6de837e73a04ac6350238` |
| assets/css/tokens.css | 2956 | `3b8ba21007481d5c8f85161c27d363a69f6ef845fbaebc7b2442137bf42fcbc7` |
| assets/icons/claude-icon.svg | 2031 | `1c5ccdefc3928a0c771b2a2c8a2ba4399fbd36a8d578d66d5da365a4801cd0aa` |
| assets/icons/digital-ocean.svg | 636 | `a87cf29628a84928965e3dd2403f4b4cc6c07013d344e9df45a0dde87f468162` |
| assets/icons/docker-icon.svg | 797 | `d90e0e6bb208ee674fa76ccc46aa7d24b0fc5b3535d32eb227975e68e694a1d5` |
| assets/icons/express.svg | 3624 | `935f6f4c7997fbc3028bd26b9c8a6f4a8f343f3bf711fd6368eb63838befed32` |
| assets/icons/figma.svg | 580 | `6876f8b8564ceed4a6d70ff1a2537cafdb1d90ed133486504c0804e110bfcdda` |
| assets/icons/github-actions.svg | 3087 | `8e3f23f6590d483e54fcf2b49e71cae7649f817fc61d6309edd135abc327f1de` |
| assets/icons/google-cloud.svg | 1069 | `df2447dbd87c8ee1169b5a9a25c617cc4f0949c7eba9e7da7c6a2711162485e4` |
| assets/icons/graphql.svg | 1651 | `69052c21c846ac30d9f9ccc5a3329c43fb750c950eb767f881f0e4f36fed9982` |
| assets/icons/jira.svg | 1017 | `144537bd8fc190c19a65d5d9cfbb1b21db066aeb57b0347724aa71e022c79ce1` |
| assets/icons/lucide-mail.svg | 292 | `8e17ab332ba908f841360b420b72d02fb606c0c0e9cc8b3943b76d9e56db0346` |
| assets/icons/mongodb-icon.svg | 569 | `01f1b126625419da8606f6e86c62cbd3f253e30c81b2e1d68a5c2f7412096763` |
| assets/icons/ms-api.svg | 349 | `0e96833cca7062b4f59f765686b692e080ece5caedd5188b0533dd36fa6becdc` |
| assets/icons/ms-code.svg | 207 | `1a404e17e626794c367e92f2ac120ad061c562275e309b60d1a44052babbe2f6` |
| assets/icons/ms-dns.svg | 487 | `b33fdbf7ead925b3431342508b7f2f9c5c516d8a94b16bbfb7d5d9c6b9b9ac36` |
| assets/icons/ms-open-in-new.svg | 255 | `b3bb33757e1603f6fa037f0dd35822ef479fc21b4bc04603873de3eb25e5cd04` |
| assets/icons/nextjs-icon.svg | 879 | `98a4a0734c3fe076cb8ce096b776909db1cc9a6f81fda86af8bc1d899b6aae2d` |
| assets/icons/nginx.svg | 814 | `edee937372ed8f86194ee2854364f3025eccd8722f3b49d00b7af7691f9f8185` |
| assets/icons/nodejs-icon.svg | 1577 | `2e8c966794c8d3a03cc23e8611488f3c8a7df4b24be0e01cf1ebf15decdbefea` |
| assets/icons/openai-icon.svg | 1589 | `8e55feee1a12e93250d0f5886dffc99cce840410614ce4196006599a12425977` |
| assets/icons/postgresql.svg | 6739 | `61a08d8fc5517fa506a707fe5976c9465e5e798a6cf2a203cfeb72b834df12cb` |
| assets/icons/python.svg | 1316 | `11e3d0ab130fb16a443b353a2873603ab3b5d369a3b583534a23b75bc0fcff65` |
| assets/icons/react.svg | 3695 | `f76f0d5f4ac4492db6e8c35f70a6b7d158ffe75bb34f8b1c2eb1a6fc80b4eee0` |
| assets/icons/si-github.svg | 839 | `0d6fb273bf5a6b1509030e6f7e6ac6455886699df846fb0164ec113e279d506d` |
| assets/icons/si-langgraph.svg | 220 | `0e0478096828113f4a2c8325803bf7b85dee4c374c81f75e193cd25409317791` |
| assets/icons/si-linkedin.svg | 541 | `80babb27157e6457ef2d07d149d5df104a05a35347339578fc444eb4373d1b7c` |
| assets/icons/slack-icon.svg | 1252 | `322a8feca7856681bd81e278a471ab1d1646a0286083012d94ca10509a3e3705` |
| assets/icons/tailwindcss-icon.svg | 778 | `e50a88461be0b8acb5d3613adf86515c84a52ca3efecc47c7a238e2dc3c7c269` |
| assets/icons/terraform-icon.svg | 334 | `09c2562f6ff860c56863aebc4a9e48c5e083e5c6dfbf40a3a5f4a066b9997560` |
| assets/icons/typescript-icon.svg | 1143 | `b5809eb8a22edf54de44d67bdb6ddfb6cd4430d2bbe5d9b9f05678a43857b68e` |
| assets/icons/vitest.svg | 1112 | `7473ea4ce3783376054c66cb72bdaed0bfacbc8713a1dbcde67708da0d127485` |
| assets/icons/vue.svg | 326 | `8e8238eb23b0ddcab29175838f0bc21a67237708ed896ff70eadcc0ee6b72268` |
| assets/js/site.js | 3683 | `4b1023dd4a2aa042d5c21c7437cdef066abf7c974e5773436d18a15206dffd3c` |
| assets/media/agentic-loop-diagram-full.png | 224852 | `99ed1a8656d7cc85c42d24dc707f9b1baa6880e0ef6c77a349b0d41a726c1200` |
| assets/media/agentic-loop-diagram.webp | 67328 | `d8407cab6dd0ce36aea8bbc4913a8c50516f7a6efe1e9185df5823b81e1833d6` |
| assets/media/altmobility-poster.jpg | 40630 | `0bd104ee669a578addf6850c6254bc4360e7fc55612b461341c58c1afa1d324d` |
| assets/media/altmobility.mp4 | 194324 | `388505b7a338ab6e1dd89fd2ef2689fbc4e6c1690d57ee59c39b58267fb7f29b` |
| assets/media/hiraya-poster.jpg | 38006 | `4890d1fe2ab38aec9841ecce81928e3e7af70ca61a6d84bb0be9f58531cfe9ed` |
| assets/media/hiraya.mp4 | 168200 | `619e4f0e873041b7aa15099d04c990bc4f5365fb34ff3e1f14afae58a9922ace` |
| assets/media/hollow-hall-poster.jpg | 42129 | `ad866b6275502b60f47c452465dc736f1eb8ac25422ad2a261424e59748229ab` |
| assets/media/hollow-hall.mp4 | 355619 | `e4a2b91f662f16e7e3b5eb1481708345b66e3478fd8fcc115acad6022e3a847d` |
| assets/media/kenneth-chibi-lying.png | 2984 | `525832672d8cf7ccb74951625229fba55b617a68d67b81330fbcaa864af5954a` |
| assets/media/kenneth-chibi.png | 3687 | `869e45cb22049baa1f631f697df4325ed2c5dcb35820be05bf853d467923ca7d` |
| assets/media/kisetsu-spa-poster.jpg | 73916 | `0f3e4f1dab5c04141465b20dbeb3a51719220159323ef6fe50b51e07f592ee42` |
| assets/media/kisetsu-spa.mp4 | 130279 | `1d2afebead4de939c14edd86716c95398e1f8a676513ad7debee2f5f3847647b` |
| assets/media/og-image.jpg | 152265 | `d55cba271a2e859b5caebd914a6142bc29e6f5b46e0535b757ec3980d8395196` |
| assets/media/staging-hub-poster.jpg | 44291 | `34a5fb891ec2014a86149136f4223b6ce0c5aaaa83faea80bcecf9df7ef0a80a` |
| assets/media/staging-hub.mp4 | 127267 | `28c6103663103158d95f27a1fb14c61004a72e0247653ca6ba966391b54b7456` |
| cv.pdf | 10266 | `ac8a593bc5082b3628fbcb045e6fa2a57e85d125a5dfbbcfd435dbdf8d98adf3` |
| favicon.svg | 318 | `1957902acc3405baaced0912b64f74f95fee25bb4123c9d7b8f0e292671b1c49` |
| index.html | 48404 | `417de070a1d10d507def59663e6402261577a4401f20f11e72a0cbb7da2757a2` |

`CNAME` is served as a static file by the live host; it and `.github/workflows/pages.yml` belong to the
source repo's deployment and must not be copied into this repo (RULES.md: no deploy, no DNS).

## Screenshots (AC1)

Real renders of the live URL by headless HeadlessChrome/159.0.8154.6 (`capture/capture.mjs`). Autoplaying videos and
the browser's own rendering can change a few bytes between runs; a repeat run reproduced four of six PNGs byte for byte; the two desktop shots differed by 17 and 2 bytes (not visually). Probe JSON was identical between the runs except `currentSrc` of the videos under reduced motion (a timing value).

| File | What it shows | Bytes | sha256 | Captured (UTC) |
| --- | --- | --- | --- | --- |
| desktop-1440x900-full.png | Full page at 1440 wide (viewport 1440x900), no scrollbar | 1059152 | `b0f14bacada1759ef4b8fe8350e7ed992f5f62b94a8acb8325851366f14ca1a5` | 2026-12-18T11:13:30.784Z |
| desktop-1440x900-rail-work.png | Viewport: scrolled so #work top is 100px down; rail highlights Work, rail CTA visible | 273409 | `5978d1d793e8d39dbb500df96c695f082af7b37470fe2c2b8d465cc153f2012e` | 2026-12-18T11:13:31.574Z |
| desktop-1440x900-footer-cta.png | Viewport: scrolled to bottom; footer Email me visible, rail CTA hidden | 125834 | `03bce482980475035b7bf6966e27c8c2646006f129ad8c04775a82e3aaf6df36` | 2026-12-18T11:13:32.825Z |
| mobile-390x844-full.png | Full page, mobile emulation 390x844 | 800463 | `bfd16ea7631e824ba23adab3f7961cb321283128f5e5297a3bd02604b76134d4` | 2026-12-18T11:13:53.278Z |
| mobile-390x844-menu-open.png | Viewport: mobile navigation dialog open (focus ring on close button) | 33155 | `e1bfe2f670fbab17abfdb2fecf34d871462c60fe7919f6882da99598fce9129f` | 2026-12-18T11:13:53.810Z |
| mobile-390x844-reduced-motion-work.png | Viewport: #work with prefers-reduced-motion: reduce; poster shown | 90911 | `3cdb077c50cd198d2096ba5c939ffa65ad3bfbe9d9ee472f1bb0d36137adccf4` | 2026-12-18T11:14:03.696Z |

## Tooling used

| Tool | Version |
| --- | --- |
| Chrome (headless shell) | HeadlessChrome/159.0.8154.6 |
| Node | v22.23.5 |
| ffprobe (asset durations) | ffmpeg 9.0.1 build in ~/.hermes/tools |
