# Canvas Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the v1 deep-blue WebGL site with the approved "page designs itself" canvas portfolio: a static, fully readable page that, on a first visit, is built live in reading order by named cursors and an auto tour.

**Architecture:** Astro static pages render the finished page (no JS needed). A small set of TypeScript modules in `src/canvas/` adds theme, Design mode, smooth navigation, the build engine and the tour on top. The build never changes layout: frames are revealed with `clip-path`, images with opacity/clip, and typed text is an `aria-hidden` overlay on top of the real text, which keeps its final size and stays in the accessibility tree.

**Tech Stack:** Astro 7 (static, base `/fatma-hazem`), TypeScript strict, plain CSS with custom properties, `@fontsource-variable/geist`, Vitest, Playwright + axe, Lighthouse CI.

**Spec:** `docs/superpowers/specs/2026-12-05-canvas-redesign.md`. **Visual and behavioural reference:** `docs/design/prototype-c.html` (open it in a browser from the repo root; its CSS and JS are the reference implementation to port; function names below refer to it).

## Global Constraints

- Prototype wins on looks and timings; the spec wins on accessibility, layout shift and real links.
- Remove `three`, `@types/three`, `gsap`, `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/hanken-grotesk`; add `@fontsource-variable/geist`. No WebGL, no animation library.
- Client JS total ≤ 30 KB gzipped (all `dist/_astro/*.js`).
- Tokens: the prototype's `[data-theme=light]` and `[data-theme=dark]` sets, `--brand:#3346F0`, plus contrast fixes: headline soft grey ≥ `#868C97` (light) / ≥ `#6E737D` (dark); every text colour meets WCAG AA for its size in both themes.
- Cursor names and colours exactly: Fatma `#3346F0`, Research `#E25A3C`, Wireframe `#5F6570`, UI `#0F9A77`, Motion `#C23E9C`.
- Storage keys exactly: `localStorage['fh-theme']` (`light`|`dark`), `sessionStorage['fh-built']` (`'1'`).
- Without JS, and under `prefers-reduced-motion: reduce`, the finished page shows immediately; the dock is hidden without JS.
- The build adds zero layout shift; real text is never removed from the DOM.
- Design mode, rulers and the build log are desktop only (hidden at ≤ 900px).
- Content: facts only from `PRODUCT.md`, `src/data/site.ts`, project files; no phone number; no "open to roles"; team projects say "Fatma led design and research"; 34ML work is words and links only.
- Test hooks: `?speed=<factor>` multiplies every build/tour duration (e.g. `0.02`); `?build=force` plays the build even if `fh-built` is set; `window.__canvas = { state: 'idle'|'building'|'done', touring: boolean, built: number, total: number }` is always kept current.
- English only; Astro `base` `/fatma-hazem`, `trailingSlash: 'always'`; all internal links via `withBase`.

## Review Focus

1. Visitor scrolls, taps or presses a key mid-tour → tour stops at once; sections in view build; scrolling to the bottom afterwards leaves nothing half-built. (Task 6 test `tour stops on wheel and the page still completes`.)
2. Skip pressed mid-typing or mid-drop → every element ends final: no overlay, no transparent text, no Times font, no thumbnail, all images visible. (Task 5 test `skip mid-build leaves a clean final page`.)
3. No JS, or reduced motion → full content visible at once; no element hidden or transparent. (Task 2 test `home renders complete without JavaScript`; Task 5 test `reduced motion skips the build`.)
4. The build adds no layout shift, and nothing overflows horizontally at 390px. (Task 5 test `build causes no layout shift`; Task 2 test `no horizontal overflow on a phone`.)
5. Headings and links keep their accessible names during the build. (Task 5 test `real text stays accessible while building`.)

---

### Task 1: Foundation and cleanup

**Files:**
- Modify: `package.json`, `package-lock.json`, `src/layouts/Base.astro`, `src/styles/tokens.css`, `src/styles/global.css`, `src/content.config.ts`, `src/data/site.ts`, `src/content/projects/{ser-el-sanaa,taxico,educational-dashboard,resrvo,book-store}.md`, `tests/unit/content.test.ts`, `tests/e2e/smoke.spec.ts`
- Delete: `src/hero/`, `src/lib/heroTier.ts`, `src/lib/fpsProbe.ts`, `src/motion/page.ts`, `src/components/HeroShell.astro`, `src/components/WorkList.astro`, `src/components/Experience.astro`, `src/components/About.astro`, `src/components/Contact.astro`, `src/components/ContactLinks.astro`, `src/pages/more.astro`, `tests/unit/heroTier.test.ts`, `tests/unit/fpsProbe.test.ts`, `tests/unit/bundle.test.ts`, `tests/e2e/hero-css.spec.ts`, `tests/e2e/hero-webgl.spec.ts`, `tests/e2e/motion.spec.ts`, `tests/e2e/home.spec.ts`, `tests/e2e/shell.spec.ts`
- Create: `tests/unit/budget.test.ts`

**Interfaces:**
- Produces: project schema fields `kind?: string` (required when `featured`), `homeScreen?: number` (0-based index into `screens`, featured only); `ExperienceItem.short: string`; `site.heroLine`, `site.bio: string`, `site.processSteps: { label: string; title: string; text: string; screen: number }[]` (TAXICO screen indices), `site.systems: { project: string; screen: number; tag: string; title: string; text: string }[]`; `Base.astro` props `{ title: string; description: string; canvasHome?: boolean }`; CSS tokens from the prototype in `tokens.css`; `html.js` class and `data-theme` set by an inline head script before paint.

- [ ] **Step 1:** Swap dependencies (remove three, @types/three, gsap, the two fontsource packages; add `@fontsource-variable/geist`); delete the files listed above.
- [ ] **Step 2: Write the failing tests.** In `content.test.ts`: featured projects have `kind` and a valid `homeScreen` (`homeScreen < screens.length`); `site.experience` entries all have `short`; `site.processSteps` has 4 entries with screens `[2, 5, 7, 0]`; `site.systems` has 4 entries whose `project` slugs exist and whose `screen` indices are valid. In `budget.test.ts`: sum of gzipped `dist/_astro/*.js` ≤ 30 * 1024 bytes and no file contains `three` or `gsap` module code (`/WebGLRenderer|gsap\.to\(/`). Update `smoke.spec.ts`: `/`, `/work/taxico/`, `/404.html` return 200 and `/more/` is gone.
- [ ] **Step 3: Run** `npm run build && npm test` — expect the new content assertions to FAIL.
- [ ] **Step 4: Implement.** Schema fields + refine. Values: kinds `ser-el-sanaa: "E-commerce"`, `taxico: "Ride-hailing"`, `educational-dashboard: "Web"`, `resrvo: "Booking app"`, `book-store: "E-commerce app"`; homeScreen `3, 0, 1, 0, 1` in that order. Experience `short`: Premium Card "Website + app", Knfrm "Web", Lugmety "Website + research", Argaam "Leaderboard", 34ML Careers "Careers page". `heroLine`: "Fatma Hazem designs products that make complicated things feel simple." (keep `heroLinePending: true`). `bio`, process step and systems copy verbatim from the prototype's Process and Systems sections. Tokens and base styles from the prototype (`:root`, both theme blocks with the contrast fixes, body dot grid, `.ul`, focus ring, `.vh`). Base layout: inline head script (prototype's first `<script>`, plus `document.documentElement.classList.add('js')`), Geist import, skip link "Skip to content" → `#main`, the file bar (prototype `.bar`, links via `withBase('/#work')` etc., "Get in touch" → `#contact`), `<main id="main">`, empty `#cursors` layer, no ClientRouter. Home and case pages temporarily render a placeholder `<h1>` so the build passes.
- [ ] **Step 5: Run** `npm run check && npm run build && npm test && npx playwright test smoke` — expect PASS.
- [ ] **Step 6: Commit** `refactor: strip v1 hero stack; canvas tokens, Geist, schema for v2`.

### Task 2: Home page markup (finished state, no JS)

**Files:**
- Create: `src/components/canvas/Board.astro`, `src/components/canvas/Hero.astro`, `src/components/canvas/Work.astro`, `src/components/canvas/Process.astro`, `src/components/canvas/Systems.astro`, `src/components/canvas/Clients.astro`, `src/components/canvas/MoreWork.astro`, `src/components/canvas/About.astro`, `src/components/canvas/Contact.astro`, `src/components/canvas/Dock.astro`, `src/styles/canvas.css`, `tests/e2e/home.spec.ts`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: Task 1 schema and `site` fields.
- Produces: `Board.astro` props `{ tag: string; href?: string; media?: boolean; external?: boolean; stop?: boolean; class?: string }` rendering `<a|div class="board [media]" [data-stop]><span class="tag">…</span><div class="face"><slot/></div><span class="sel"><i></i>×4</span>[<span class="dim">Open case study</span> when href is internal]</a>`. Sections are `<section class="sec" id=… data-name=…>` with a `.cap` (h2 + p), in the spec's order; hero is `<section class="hero" data-name="the intro">`; `#flow` contains `<svg id="noodles">` and four `.pstep`; Dock markup with ids `dots count prog skip replay tourbtn m-prev m-des theme`, and `<aside class="log">` with `#logrows`.

- [ ] **Step 1: Write the failing tests** in `home.spec.ts`: (a) `home renders complete without JavaScript` — context `javaScriptEnabled:false`; the h1 text equals `site.heroLine`; 5 work boards link to `/fatma-hazem/work/<slug>/` in featured order; 4 process steps; 4 systems boards; 5 client rows; 6 more-work links to behance.net with `target=_blank`; contact `mailto:` link; CV link `/fatma-hazem/cv/Fatma_Hazem_CV.pdf`; every `.face img` has non-empty alt; the dock is not visible. (b) `no horizontal overflow on a phone` — 390×844, `document.documentElement.scrollWidth <= 390`. (c) axe has no serious/critical violations in light and in dark (`localStorage fh-theme`).
- [ ] **Step 2: Run** `npx playwright test home` — expect FAIL.
- [ ] **Step 3: Implement** the components by porting the prototype's markup and CSS (`.hero`, `.work`, `.flow`, `.sys`, `.xp`, `.more`, `.about`, `.contact`, `.dock`, `.log`, `.ruler`, `#insp`, `.pad`, board/selection/dim styles and the ≤ 900px rules) into `canvas.css`. Images via `astro:assets` `<Image>` with `sizes` matching the grid; hero has no images; every image below the hero `loading="lazy"`. Work captions: `<b>{title}</b><span>{kind}, {team ? 'team' : 'solo'}</span><p>{summary}{team ? ' Fatma led design and research.' : ''}</p>`. Dock hidden unless `html.js`.
- [ ] **Step 4: Run** `npm run check && npx playwright test home smoke` — expect PASS. Compare against the prototype at 1440 and 390 by screenshot; fix differences.
- [ ] **Step 5: Commit** `feat: canvas home page, finished state`.

### Task 3: Case-study pages and 404

**Files:**
- Modify: `src/pages/work/[slug].astro`, `src/pages/404.astro`, `src/components/case/*.astro` (rewrite or replace with Board-based markup), `tests/e2e/case.spec.ts`

**Interfaces:**
- Consumes: `Board.astro`, Base layout, project data.

- [ ] **Step 1: Write the failing tests** in `case.spec.ts`: for `/work/taxico/` the title artboard shows title, role, year, tools and a Behance link (`target=_blank`); every screen renders as a media board with its alt; "Next project" links to `/work/educational-dashboard/`; axe clean in both themes; no horizontal overflow at 390px. `/404.html` shows "Page not found" and a link to `/fatma-hazem/`.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** in the canvas system (spec "Case-study pages"): frame tags "Case study / {title}", "Overview", "Problem", "Process", "Screens", "What she learned", "Next project"; sections only when their data exists.
- [ ] **Step 4: Run** `npx playwright test case smoke` — expect PASS.
- [ ] **Step 5: Commit** `feat: case-study and 404 pages on the canvas`.

### Task 4: Theme, Design mode, smooth navigation, arrows

**Files:**
- Create: `src/canvas/ease.ts`, `src/canvas/theme.ts`, `src/canvas/scroll.ts`, `src/canvas/rulers.ts`, `src/canvas/inspector.ts`, `src/canvas/noodles.ts`, `src/canvas/main.ts`, `tests/unit/ease.test.ts`, `tests/e2e/interact.spec.ts`
- Modify: `src/layouts/Base.astro` (one `<script>` importing `src/canvas/main.ts`)

**Interfaces:**
- Produces: `ease.ts`: `easeInOutCubic(p: number): number`, `easeOutCubic(p: number): number`, `glideMs(distance: number, msPerPx: number, min: number, max: number): number`, `clamp(v: number, a: number, b: number): number`, `speedFactor(search: string): number` (parses `?speed`, default 1, clamped to [0.01, 4]); `scroll.ts`: `smoothTo(y: number): Promise<boolean>` (cancelled by wheel/touch/key; instant under reduced motion), `onUserTakeover(cb: () => void): void`; `noodles.ts`: `drawNoodles(flow: HTMLElement, animate: boolean): void`; `theme.ts`: `initTheme(): void`; `inspector.ts`: `initDesignMode(): void`; `main.ts`: `initCanvas(): void` runs on every page.

- [ ] **Step 1: Write the failing tests.** `ease.test.ts`: `easeInOutCubic(0)=0`, `(.5)=.5`, `(1)=1`; `easeOutCubic(1)=1`; `glideMs(100,.5,300,900)=300`, `glideMs(4000,.5,300,900)=900`; `speedFactor('?speed=0.02')=0.02`, `speedFactor('')=1`, `speedFactor('?speed=0')=0.01`. `interact.spec.ts` (built page: use `sessionStorage fh-built=1` via `addInitScript`): theme toggle flips `data-theme` and persists across reload; clicking bar "Process" changes `scrollY` over ≥ 5 frames (not a jump), ends with `#process .cap` top within 60–120px of the viewport top, and sets `location.hash` to `#process`; a wheel event during the glide stops it; in Design mode, clicking a work board does not navigate and shows `#insp.on.pin` with text matching `/\d+ × \d+/`; placeholder `href="#"` never moves the page; process arrows: `#noodles path` count is 6.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** by porting the prototype: theme toggle, `setMode`, `buildRulers`, inspector (`inspect`, pads, ruler bands, click-to-pin, `pinned`), click handler for `#` links and in-page hashes (`smoothTo`, stop tour hook), `noodles`. Rulers and inspector only on desktop (≥ 901px).
- [ ] **Step 4: Run** `npm test && npx playwright test interact` — expect PASS.
- [ ] **Step 5: Commit** `feat: theme, Design mode inspector, smooth navigation, prototype arrows`.

### Task 5: Build engine (home)

**Files:**
- Create: `src/canvas/cursors.ts`, `src/canvas/layers.ts`, `src/canvas/images.ts`, `src/canvas/build.ts`, `src/canvas/gate.ts`, `tests/unit/gate.test.ts`, `tests/e2e/build.spec.ts`
- Modify: `src/canvas/main.ts`, `src/styles/canvas.css`, `src/layouts/Base.astro` (head script adds `prebuild building wire` when `shouldBuild` would be true)

**Interfaces:**
- Consumes: `ease.ts`, `scroll.ts`, `noodles.ts`.
- Produces: `gate.ts`: `shouldBuild(o: { reducedMotion: boolean; built: boolean; force: boolean; isHome: boolean }): boolean` (true iff isHome && !reducedMotion && (force || !built)); `styleName(fontSizePx: number, weight: number): string` (`"Geist Medium, 78"`; 400/450 Regular, 500 Medium, 550/600 Semibold); `cursors.ts`: `type Cursor = { name; color; x; y; busy; el }`, `createCursors(layer: HTMLElement): Record<'Fatma'|'Research'|'Wireframe'|'UI'|'Motion', Cursor>`, `moveTo(c, x, y, ms): Promise<void>`, `place(c, x, y)`, `show(c, on)`; `layers.ts`: `typeLayer(el: HTMLElement, ms: number, opts: { dims: boolean }): Promise<void>`, `styleLayers(els: HTMLElement[], cursor?: Cursor, chip?: boolean): Promise<void>`, `finishLayers(): void`; `images.ts`: `placeImage(board: HTMLElement, cursor: Cursor | null): Promise<void>`; `build.ts`: `startBuild(opts: { speed: number }): void`, `buildSection(sec: HTMLElement): Promise<void>`, `finishBuild(): void`, `onBuildEvent(cb: (e: 'hero-done'|'section-done'|'done') => void): void`; updates `window.__canvas`.

- [ ] **Step 1: Write the failing tests.** `gate.test.ts`: the `shouldBuild` truth table (reduced motion → false even with force; built && !force → false; force → true; !isHome → false); `styleName(78,500)='Geist Medium, 78'`, `styleName(15,400)='Geist Regular, 15'`, `styleName(19,550)='Geist Semibold, 19'`. `build.spec.ts` (all with `?speed=0.02&build=force`, scrolling the page manually to the bottom in steps since the tour arrives in Task 6, or calling sections into view): `build completes` — `__canvas.state` reaches `done`, `built === total`, and no `.lofi`, `.unbuilt`, `.layer`, `.tbox`, `.ghost` remain; `skip mid-build leaves a clean final page` — click Skip 300 ms in at `speed=1`, same assertions plus every `.face img` has computed opacity 1 and no element has computed font-family containing "Times"; `reduced motion skips the build` — `reducedMotion:'reduce'`, h1 visible and opaque at first paint, `__canvas.state === 'done'`, no cursors visible; `returning visit skips the build` — `fh-built=1`, no `.lofi`; `build causes no layout shift` — a `PerformanceObserver('layout-shift')` started in `addInitScript` sums to < 0.01 by `done` (ignore entries with `hadRecentInput`); `real text stays accessible while building` — at `speed=1`, 500 ms in, `getByRole('heading', { level: 1 })` has the full `site.heroLine` as its accessible name and the Email link is found by role and name.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** by porting the prototype's `drawBoard`, `typeRaw`/`styleUp`/text boxes (`boxOn`, `loopBoxes`), `chip`, `placeImage`, `writeText`, `buildHero`, `buildSection` (reading order: `.cap`, then per board: draw → place image → type board text → type its figcaption/`.step`; Process ends with Motion + `drawNoodles(flow,true)`), log, counter, `prepare`/`finish`, Skip/Replay, and the IntersectionObserver fallback (`threshold:0`, `rootMargin:'0px 0px -30% 0px'`). Changes from the prototype, required by the spec: (1) **overlay text** — `typeLayer` inserts `<span class="layer" aria-hidden="true">` holding a deep clone of the element's children, absolutely positioned over the element (`inset:0`; inline hosts get `white-space:nowrap`), types into the clone's text nodes, and the real element is only made `color:transparent` (descendants too, except `.layer` and its children) until its layer is removed; never blank or replace real text nodes. (2) Frames start empty: unbuilt text is transparent, list rules transparent until their board has text, images opacity 0 until placed. (3) Every duration multiplied by `speedFactor(location.search)`. (4) `placeImage` awaits `img.decode()` (max 1500 ms) before the drop and uses `img.currentSrc` for the thumbnail. (5) `window.__canvas` kept current.
- [ ] **Step 4: Run** `npm test && npx playwright test build home` — expect PASS. Watch one full build at `speed=1` in Chrome at 1440×900 next to the prototype; fix differences.
- [ ] **Step 5: Commit** `feat: build engine: frames, typed text layers, placed images`.

### Task 6: The tour

**Files:**
- Create: `src/canvas/tour.ts`, `tests/e2e/tour.spec.ts`
- Modify: `src/canvas/build.ts`, `src/canvas/main.ts`

**Interfaces:**
- Consumes: `build.ts` (`buildSection`, `onBuildEvent`), `scroll.ts`, `ease.ts`.
- Produces: `tour.ts`: `startTour(): Promise<void>`, `stopTour(): void`, `isTouring(): boolean`, `follow(el: HTMLElement): Promise<void>`.

- [ ] **Step 1: Write the failing tests** in `tour.spec.ts` (`?speed=0.03&build=force`): `tour builds the page top to bottom` — record `scrollY` every 50 ms while `__canvas.touring`; before the final return to top, no sample is more than 40 px above the previous one; `__canvas.state` ends `done` and the page ends at `scrollY < 5`; `tour stops on wheel and the page still completes` — wheel 1 s in, `touring` false within 100 ms; then scroll to the bottom in 400 px steps and `state` reaches `done`; `nav click stops the tour` — click "Get in touch" mid-tour: touring false, `#contact` gets built (`.filled`); `Tour button replays on a built page` — with `fh-built=1`, click Tour: `touring` true and `scrollY` increases; clicking it again stops it.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** by porting the prototype's `tour`, `glide`, `follow` (scroll just enough; above → to top-110, below → bottom-aligned at viewport-110), `stopTour` (also kicks `buildSection` for sections in view), takeover listeners (wheel, touchstart, keydown, pointerdown outside the dock), the Tour button, and "IO builds only when not touring". Tour starts 450 ms after `hero-done`, then the IO observes.
- [ ] **Step 4: Run** `npx playwright test` (all) and `npm test` — expect PASS.
- [ ] **Step 5: Commit** `feat: auto tour that drives the build in reading order`.

### Task 7: Docs, budgets, release checks

**Files:**
- Modify: `DESIGN.md`, `.impeccable/design.json`, `.impeccable/surfaces/src-pages-index-astro.md`, `PRODUCT.md` (Stack line: no WebGL; Brand Commitments: canvas direction, Fatma's three references), `README.md`, `lighthouserc.json`, `lighthouserc.ci.json`, `CLAUDE.md` (if any instruction mentions the old hero)

- [ ] **Step 1:** Rewrite `DESIGN.md` and `design.json` from the built site (tokens, type, board/selection components, motion grammar of the build, cursor set). Update the surface brief's direction contract to the canvas world.
- [ ] **Step 2:** Lighthouse: run `npx lhci autorun` locally (the run plays the build — first visit); keep accessibility ≥ 0.95 and CLS ≤ 0.05 as errors; record performance.
- [ ] **Step 3: Run** `npm run check && npm run build && npm test && npm run e2e` — all PASS.
- [ ] **Step 4: Commit** `docs: DESIGN.md, product and brief for the canvas redesign`.
