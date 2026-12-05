---
version: 2
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/layouts/Base.astro", "src/components/canvas/*", "src/canvas/*"]
---

# Home surface

Mode: Experience. Audience: hiring managers and design leads, one to two minutes, laptop first, phone from LinkedIn. Job: show how Fatma thinks within seconds, get them into a case study, then to email, LinkedIn or the CV. Proof: her five featured Behance case studies (real covers and screens), TAXICO process artefacts, design-system artefacts, six additional Behance projects, and 34ML work in words with public live links only. Constraints: no 34ML designs, no phone number, no invented claims, no "open to roles" copy; no-JS and reduced-motion views render the complete finished page immediately with zero layout shift.

Build path: code-led (canvas redesign v2 approved from `docs/design/prototype-c.html` and `docs/superpowers/specs/2026-12-05-canvas-redesign.md`).

## Direction contract

THESIS: The page designs itself on a Figma-like canvas. On a first visit, five named cursors replay Fatma's own design process in reading order — drawing empty artboards, dragging real project files in, typing raw text, and styling it into Geist — while an auto tour glides down the page. Visitors can skip at any time or switch into Design mode to inspect frames and measurements.

OWN-WORLD: Calm light-first design workspace (`#ECEDF0` dot grid, `#FFFFFF` artboards, `#111318` ink, `#626975` muted, `#868C97` soft headline grey) with a full dark theme (`#131418` canvas, `#1C1E23` text boards, `#F1F2F4` light image plates so white-background mockups stay crisp). Single brand accent: ultramarine `#3346F0` (dark `#8392FF`) for selections, corner handles, dimension pills, primary CTA, prototype arrows, and the Contact board. Five cursor colours (`Fatma #3346F0`, `Research #E25A3C`, `Wireframe #5F6570`, `UI #0F9A77`, `Motion #C23E9C`) reserved strictly for cursors, chips, dock dots, and build-log badges. Type: self-hosted `Geist Variable` only, with `Times New Roman 16px` used intentionally for the raw unstyled layer during live typing.

STORY: Sticky file bar ("Fatma Hazem / Portfolio 2026", Work · Process · About, "Get in touch") → Hero (Intro artboard + Currently at 34ML artboard) → Selected work (5 featured case studies on a 12-column staggered grid) → Process (4 TAXICO artefacts connected by SVG prototype arrows) → Systems (4 design-system artefacts) → At 34ML (5 client rows, words + live links only) → More work (6 non-featured Behance boards) → About (bio, Education, Tools, Skills) → Contact (full ultramarine board with big email, LinkedIn, Behance, Download CV).

FIRST VIEWPORT: Full-width dot-grid canvas beneath the 52px translucent file bar. Two artboards fill the opening viewport (`1.75fr / 1fr`): left "Intro" board with display headline, role/city, and direct links (Email, LinkedIn, Behance, Download CV); right "Currently" board with her 34ML role since Oct 2024, five client rows, and education line. Bottom-center floating dock (hidden without JS) holds cursor dots, layer counter, progress bar, Skip/Replay, Tour, Preview|Design toggle, and theme switcher. Mobile (`<= 900px`): single-column stack with no rulers, Design mode, or build log.

FORM: Inspired by Fatma's three references (`avivashishta.com/lab/agents-at-work`, `brandon-ta.com/styles/studio`, `califa.github.io/swarm-site`). Motion grammar: draw frame (`clip-path` + live `W × H` pill) → drag image (`.ghost` thumbnail + circular `clip-path` drop) → type raw (`aria-hidden` Times 16px overlay + `.tbox` + caret) → style up (Geist swap + style chip + property transition). Real text never leaves the DOM or accessibility tree; CLS stays near zero.

FINISH: Every shipping change is verified with `npm run check`, `npm run build`, `npm test` (content, leak scan, <= 30 KB gzipped JS budget), `npm run e2e` (Playwright + axe in light/dark), and Lighthouse CI (`accessibility >= 0.95`, `CLS <= 0.05`), and documented in `DESIGN.md` and `.impeccable/design.json`.
