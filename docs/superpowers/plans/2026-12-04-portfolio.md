# Fatma Hazem Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Fatma Hazem's portfolio: a static Astro site with a WebGL "constellation" hero of project cards in a deep-blue world, five case studies, and a light, smooth, accessible experience, deployed to GitHub Pages.

**Architecture:** Astro static output with a content collection of projects. All content and navigation are plain HTML first. The hero layers progressively: static poster → CSS 3D cards → Three.js scene, chosen at runtime by a pure tier function. GSAP drives page motion. Visual decisions run through the `impeccable` skill.

**Tech Stack:** Astro (latest stable, static), TypeScript, Three.js, GSAP + ScrollTrigger, Vitest (unit), Playwright (e2e against `astro preview`), GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-04-portfolio-design.md` (with `PRODUCT.md`)

## Global Constraints

- Site URL `https://mostafa7arafa.github.io/fatma-hazem/`; Astro `site: 'https://mostafa7arafa.github.io'`, `base: '/fatma-hazem'`. Every internal URL goes through `import.meta.env.BASE_URL`.
- English only. Refer to her as Fatma / she.
- Never publish her phone number (`+201158135896`, `01158135896`, `1158135896` in any spacing). `_private/` is never committed or read by build code.
- 34ML work: words + links only (premiumcard.net, knfrm.com, lugmety.com, 34ml.com/careers; Argaam has no link). No images of client work.
- No invented facts: no metrics, testimonials, awards. Case-study sections without a real source are omitted.
- Team projects (Ser El Sanaa, TAXICO, Resrvo) show "Team project · Fatma led design and research".
- Email shown: `fatmahazem233@gmail.com`. LinkedIn `https://www.linkedin.com/in/fatma-hazem-38221b240`. Behance `https://www.behance.net/fatmahazem1`.
- No blocking loader. Hero JS ≤ 200 KB gzipped. DPR capped at 2 (1.5 on touch). Render loop paused off-screen and when the tab is hidden.
- `prefers-reduced-motion: reduce` → no drift, no camera moves, fades only.
- Targets: Lighthouse mobile performance ≥ 90, accessibility ≥ 95, CLS < 0.05.
- Placeholders awaiting Fatma (hero line, featured order, photo) are marked in content with `pendingFatma: true` and listed in the README.

## Review Focus

1. **Deep links under the base path:** opening or refreshing `/fatma-hazem/work/taxico/` directly, and every asset on it, must work (not just navigation from home). Test in Task 1 and Task 6.
2. **No WebGL / reduced motion / weak device:** the visitor still sees every project card and can open every case study. Test in Task 7 and Task 9.
3. **Keyboard and screen reader:** every hero card is a real, focusable link in DOM order with a visible focus ring; the canvas is `aria-hidden`. Test in Task 9.
4. **Touch phones:** a tap on a hero card opens the case study (no hover-only affordance), and the hero never traps vertical scroll. Test in Task 9.
5. **Phone number leak:** no phone digits anywhere in `dist/`, including the CV PDF's text and metadata. Test in Task 3 and Task 11.

---

## File Structure

```
astro.config.mjs                 site/base, integrations
package.json, tsconfig.json
playwright.config.ts             webServer = astro preview, baseURL with /fatma-hazem/
vitest.config.ts
.github/workflows/deploy.yml     build + test + Pages deploy
src/content.config.ts            projects collection schema
src/content/projects/*.md        one file per project (featured + more)
src/assets/projects/<slug>/      optimized images per project
src/data/site.ts                 name, title, links, 34ML experience entries
src/styles/tokens.css            color/type/space/motion tokens (from impeccable)
src/styles/global.css
src/layouts/Base.astro           head, fonts, header, footer, page transitions
src/components/ContactLinks.astro
src/components/HeroShell.astro   HTML layer: name, line, card links, poster
src/components/WorkList.astro, Experience.astro, About.astro, Contact.astro
src/components/case/*.astro      case-study sections
src/pages/index.astro, work/[slug].astro, more.astro, 404.astro
src/lib/url.ts                   withBase(path)
src/lib/heroTier.ts              pure tier choice
src/lib/fpsProbe.ts              frame-rate check
src/hero/css3d.ts                CSS 3D card motion
src/hero/scene.ts                Three.js scene (lazy chunk)
src/hero/mount.ts                picks tier, mounts, pauses
src/motion/page.ts               GSAP scroll + transitions
public/cv/Fatma_Hazem_CV.pdf     phone-free CV
tests/unit/*.test.ts, tests/e2e/*.spec.ts
.impeccable/surfaces/...         surface brief with direction contract (impeccable writes it)
DESIGN.md                        written at finish by impeccable documenter
```

---

### Task 1: Scaffold, base path, test harness, CI deploy

**Files:** Create `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `src/lib/url.ts`, `src/pages/index.astro` (placeholder), `.github/workflows/deploy.yml`, `tests/unit/url.test.ts`, `tests/e2e/smoke.spec.ts`, `README.md`

**Interfaces:**
- Produces: `withBase(path: string): string` (joins `import.meta.env.BASE_URL` and path, no double slashes, keeps `#hash`). npm scripts: `dev`, `build`, `preview`, `test` (vitest run), `e2e` (playwright test), `check` (astro check).

- [ ] **Step 1:** Scaffold Astro (minimal, TypeScript strict) in the repo root without touching `_private/`, `docs/`, `PRODUCT.md`, `CLAUDE.md`. Set `site`/`base` per Global Constraints, `trailingSlash: 'always'`. Add Vitest and Playwright (chromium only).
- [ ] **Step 2: Failing test** `tests/unit/url.test.ts`: `withBase('/work/taxico/')` → `'/fatma-hazem/work/taxico/'`; `withBase('work/taxico/')` → same; `withBase('/')` → `'/fatma-hazem/'`; `withBase('/#contact')` → `'/fatma-hazem/#contact'`. Run `npm test` → FAIL.
- [ ] **Step 3:** Implement `withBase` in `src/lib/url.ts`. Run `npm test` → PASS.
- [ ] **Step 4: e2e smoke** `tests/e2e/smoke.spec.ts`: `GET /fatma-hazem/` → 200 and `<title>` contains "Fatma Hazem". Playwright `webServer`: `npm run build && npm run preview -- --port 4321`, `baseURL: 'http://localhost:4321/fatma-hazem/'`. Run `npm run e2e` → PASS.
- [ ] **Step 5:** `deploy.yml`: on push to `main`: `npm ci`, `npm run check`, `npm test`, `npx playwright install --with-deps chromium`, `npm run e2e`, `npm run build`, upload `dist` with `actions/upload-pages-artifact`, deploy with `actions/deploy-pages`. Permissions `pages: write`, `id-token: write`.
- [ ] **Step 6:** Enable Pages with Actions as source: `gh api -X POST repos/mostafa7arafa/fatma-hazem/pages -f build_type=workflow` (ignore "already exists").
- [ ] **Step 7:** Commit `chore: scaffold Astro site with tests and Pages deploy`, push, and confirm the workflow goes green (`gh run watch`) and `https://mostafa7arafa.github.io/fatma-hazem/` returns 200.

### Task 2: Project content from Behance

**Files:** Create `src/content.config.ts`, `src/content/projects/*.md` (11), `src/assets/projects/<slug>/*`, `src/data/site.ts`, `tests/unit/content.test.ts`

**Interfaces:**
- Produces: collection `projects` with schema:
  `{ title: string; slug: string; featured: boolean; order: number; summary: string (≤140 chars); year?: number; tools: string[]; team: boolean; role: string; behanceUrl: string; cover: image(); screens: { src: image(); alt: string; caption?: string }[]; problem?: string; process?: string[]; learned?: string; pendingFatma?: boolean }`
- Produces: `site` in `src/data/site.ts`: `{ name: 'Fatma Hazem'; title: 'UI/UX & Product Designer'; heroLine: string; heroLinePending: true; email; linkedin; behance; cvPath: '/cv/Fatma_Hazem_CV.pdf'; experience: { client: string; what: string; url?: string }[]; education: {...}[]; tools: string[] }`

- [ ] **Step 1: Failing test** `tests/unit/content.test.ts` (reads the md frontmatter with gray-matter or Astro's loader): exactly 5 `featured` projects with slugs `ser-el-sanaa`, `taxico`, `educational-dashboard`, `resrvo`, `book-store`, orders 1–5 in that order; `team === true` exactly for `ser-el-sanaa`, `taxico`, `resrvo` and their `role` is `'Team project · Fatma led design and research'`; every featured has ≥ 3 screens with non-empty `alt`; every project's `behanceUrl` starts with `https://www.behance.net/gallery/`. `site.experience` has 5 entries; Argaam has no `url`; the other four URLs equal the Global Constraints links. Run → FAIL.
- [ ] **Step 2:** Use Claude in Chrome (load the `claude-in-chrome` skill) to open each Behance project from `PRODUCT.md`, read its text, and save its images. Download into a fresh scratch dir, inspect, then convert to WebP/AVIF (≤ 2400 px wide, quality ~80) with `magick` into `src/assets/projects/<slug>/`. Select key screens; never paste whole boards. For the 6 non-featured projects, cover only.
- [ ] **Step 3:** Write the 11 md files from Behance text, rewritten into the schema. Omit `problem`/`process`/`learned` where Behance has no source. Fill `site.ts` from the CV wording (Experience entries copy the CV's descriptions; `heroLine` drafted from the CV profile sentence).
- [ ] **Step 4:** Run `npm test` → PASS; `npm run check` → no errors.
- [ ] **Step 5:** Commit `content: add projects from Behance and site data`.

### Task 3: Phone-free CV

**Files:** Create `public/cv/Fatma_Hazem_CV.pdf`, `tests/unit/cv.test.ts`, `scripts/make-cv.sh` (documents how it was made; reads from `_private/` only when run by hand)

- [ ] **Step 1: Failing test** `tests/unit/cv.test.ts`: run `pdftotext public/cv/Fatma_Hazem_CV.pdf -` and `exiftool`/`pdfinfo`; assert no match for `/\+?20?\s*1?1\s*5\s*8\s*1\s*3\s*5\s*8\s*9\s*6/` and no `tel:` URI in the raw bytes; assert it still contains `fatmahazem233@gmail.com` and `UI/UX Designer`. Run → FAIL (file missing).
- [ ] **Step 2:** Produce the PDF from `_private/Fatma_Hazem_UIUX_Designer_CV.pdf` by truly removing the phone text and its `tel:` link (e.g. edit the content stream with `qpdf --qdf` + text removal, or rebuild the header line; a drawn box over the text does not count). Strip metadata.
- [ ] **Step 3:** Run the test → PASS. Open the PDF as an image (`pdftoppm -png -r 80`) and look at the header: layout intact, separators tidy.
- [ ] **Step 4:** Show the rendered first page to Mostafa and wait for his OK before committing. Then commit `content: add phone-free CV`.

### Task 4: Visual world and site shell

**Files:** Create `src/styles/tokens.css`, `src/styles/global.css`, `src/layouts/Base.astro`, `src/components/ContactLinks.astro`, self-hosted font files under `src/assets/fonts/`, `.impeccable/surfaces/...` (via the impeccable CLI), `tests/e2e/shell.spec.ts`

**Interfaces:**
- Produces: `<Base title description>` layout with slot; `<ContactLinks variant="hero|header|footer" />` rendering email (`mailto:`), LinkedIn, Behance, and "Download CV" (`withBase(site.cvPath)`, `download` attribute). CSS custom properties namespaced `--c-*` (color), `--f-*` (font), `--s-*` (space), `--m-*` (motion).

- [ ] **Step 1:** Invoke the `impeccable` skill for the home surface (mode: Experience). The direction is pinned by the user (record `seed: none (pinned)` and quote: "A was also top notch and easy to understand and the colors was pretty"; world: Tuba-Ozkan-style deep-blue space, soft glow, interactive 3D card grid that is the navigation; first viewport: Fatma's real project cards floating in that space with her name and links in HTML). Write the six-block direction contract into the surface brief with `impeccable surface-brief write`. Choose faces (not on impeccable's banned-default list) and the palette (commit the deep blue at page scale; text contrast AA). Read `reference/craft-floor.md` before writing UI code.
- [ ] **Step 2: Failing test** `tests/e2e/shell.spec.ts`: on `/fatma-hazem/`, header contains links with `href` `mailto:fatmahazem233@gmail.com`, the LinkedIn URL, the Behance URL, and a CV link ending `/fatma-hazem/cv/Fatma_Hazem_CV.pdf` that returns 200; a "Skip to work" link is the first focusable element; `html[lang="en"]`. Run → FAIL.
- [ ] **Step 3:** Build tokens, global styles, `Base.astro`, `ContactLinks.astro` per the contract. Fonts preloaded, `font-display: swap`.
- [ ] **Step 4:** Run `npm run e2e` → PASS. Commit `feat: visual world tokens and site shell`.

### Task 5: Home page content sections (static)

**Files:** Create `src/components/HeroShell.astro`, `WorkList.astro`, `Experience.astro`, `About.astro`, `Contact.astro`; modify `src/pages/index.astro`; Test `tests/e2e/home.spec.ts`

**Interfaces:**
- Consumes: `projects` collection, `site`, `withBase`, `<Base>`, `<ContactLinks>`.
- Produces: `HeroShell` renders `<section id="hero" data-hero>` containing `<h1>` (name), title, `heroLine`, `<ul data-hero-cards>` of `<li><a data-card data-slug href=withBase('/work/<slug>/')>` for each featured project plus About/Experience/Contact anchor cards (`data-card-kind="section"`), and a static poster image (`data-hero-poster`) sized to avoid CLS. Later tasks attach motion to `[data-hero-cards] a[data-card]`.

- [ ] **Step 1: Failing test** `tests/e2e/home.spec.ts`: `h1` text "Fatma Hazem"; hero has 5 project card links in order Ser El Sanaa, TAXICO, Educational Dashboard, Resrvo, Book store, each `href` ending `/fatma-hazem/work/<slug>/`; sections `#work`, `#experience`, `#about`, `#contact` exist; `#experience` lists Premium Card, Knfrm, Lugmety, Argaam, 34ML careers with the four external links (`target="_blank" rel="noopener"`), and contains no `<img>`; `#work` shows team label on the three team projects; a "More work" link to `/fatma-hazem/more/`. Run → FAIL.
- [ ] **Step 2:** Build the components and page. Images via `astro:assets` `<Image>` with explicit sizes, lazy except the hero poster.
- [ ] **Step 3:** Run → PASS. Commit `feat: home page sections`.

### Task 6: Case studies, More work, 404

**Files:** Create `src/pages/work/[slug].astro`, `src/components/case/{CaseHeader,CaseSection,ScreenGallery,NextProject}.astro`, `src/pages/more.astro`, `src/pages/404.astro`; Test `tests/e2e/case.spec.ts`

**Interfaces:**
- Consumes: `projects` (featured only for `[slug]`), `withBase`.
- Produces: case pages at `/work/<slug>/` with header (`title`, `role`, `year`, `tools`), optional Problem/Process/Learned sections, screen gallery, `NextProject` linking to the next featured project by `order`, wrapping from 5 to 1.

- [ ] **Step 1: Failing test** `tests/e2e/case.spec.ts`: for each featured slug, `page.goto` directly (deep link) → 200, `h1` = title, every `<img>` loaded (`naturalWidth > 0`); a project whose md lacks `learned` renders no "What I learned" heading; Book store's next link → Ser El Sanaa; `/fatma-hazem/more/` lists the 6 non-featured projects each linking to its `behanceUrl`; `/fatma-hazem/does-not-exist/` serves the 404 page with a link home. Run → FAIL.
- [ ] **Step 2:** Implement pages and components.
- [ ] **Step 3:** Run → PASS. Commit `feat: case study pages, more work, 404`.

### Task 7: Hero tier choice and frame-rate probe

**Files:** Create `src/lib/heroTier.ts`, `src/lib/fpsProbe.ts`; Test `tests/unit/heroTier.test.ts`, `tests/unit/fpsProbe.test.ts`

**Interfaces:**
- Produces: `type HeroTier = 'webgl' | 'css' | 'static'`;
  `chooseHeroTier(env: { webgl2: boolean; reducedMotion: boolean; deviceMemory?: number; cores?: number; saveData?: boolean }): HeroTier`;
  `probeFps(sample: (cb: FrameRequestCallback) => number, frames = 30): Promise<number>` (median fps);
  `shouldDowngrade(fps: number): boolean` (true below 45).

- [ ] **Step 1: Failing tests:** `reducedMotion` → `'static'` regardless of others; `saveData` → `'css'`; `webgl2: false` → `'css'`; `deviceMemory: 2` → `'css'`; `cores: 2` → `'css'`; `{webgl2: true, deviceMemory: 8, cores: 8}` → `'webgl'`; missing `deviceMemory`/`cores` (Safari/Firefox) with `webgl2: true` → `'webgl'`. `shouldDowngrade(44.9) === true`, `shouldDowngrade(45) === false`. `probeFps` with a fake rAF stepping 16.67 ms returns ≈ 60 (±1). Run → FAIL.
- [ ] **Step 2:** Implement. Run → PASS. Commit `feat: hero tier selection`.

### Task 8: CSS 3D hero tier

**Files:** Create `src/hero/css3d.ts`, `src/hero/mount.ts`; modify `HeroShell.astro` (import script); Test `tests/e2e/hero-css.spec.ts`

**Interfaces:**
- Consumes: `chooseHeroTier`, `[data-hero-cards] a[data-card]`.
- Produces: `mountCss3d(root: HTMLElement): () => void` (returns teardown); `mountHero(root: HTMLElement): Promise<HeroTier>` sets `root.dataset.tier` and exposes `window.__hero = { tier, running: boolean }` for tests.

- [ ] **Step 1: Failing test** with `?tier=css` override (only honored when `import.meta.env.DEV` or the query is present on preview builds): hero gets `data-tier="css"`; cards have a `transform` containing `matrix3d` or `perspective` after mouse move; clicking a card navigates to its case page; with `page.emulateMedia({ reducedMotion: 'reduce' })` the tier is `static` and cards have no transform animation. Run → FAIL.
- [ ] **Step 2:** Implement: cards arranged in a perspective grid, slow drift and cursor tilt via one rAF loop writing `transform` only; IntersectionObserver + `visibilitychange` set `running=false`. Touch: no tilt, tap navigates.
- [ ] **Step 3:** Run → PASS. Commit `feat: CSS 3D hero tier`.

### Task 9: WebGL constellation scene

**Files:** Create `src/hero/scene.ts`; modify `src/hero/mount.ts`; Test `tests/e2e/hero-webgl.spec.ts`, `tests/unit/bundle.test.ts`

**Interfaces:**
- Consumes: `mountHero`, `chooseHeroTier`, `probeFps`, `shouldDowngrade`, card links (`data-slug`, `href`, cover image URL in `data-cover`).
- Produces: `createScene(canvas: HTMLCanvasElement, cards: { slug: string; href: string; cover: string; label: string }[], opts: { dprCap: number; onOpen(href: string): void }): { start(): void; stop(): void; dispose(): void }`, loaded with dynamic `import()` after `load` + idle.

- [ ] **Step 1: Failing tests:** `hero-webgl.spec.ts` (Chromium with WebGL via SwiftShader): after load, `canvas[data-hero-canvas]` exists with `aria-hidden="true"`; `data-tier="webgl"`; the HTML card links are still in the DOM, focusable via Tab in project order with visible focus outline (computed `outline-style` ≠ `none`); scrolling hero out of view → `window.__hero.running === false`; `document.visibilityState` hidden (emulate via `page.evaluate` dispatch) → `running === false`; touch emulation (`hasTouch`, mobile viewport 390×844): tapping the first card's on-screen position navigates to `/fatma-hazem/work/ser-el-sanaa/`, and `page.mouse.wheel` / touch swipe over the hero scrolls the page (scrollY increases); with reduced motion → no canvas. `bundle.test.ts`: after `npm run build`, gzip size of the scene chunk plus its Three.js imports ≤ 200 KB. Run → FAIL.
- [ ] **Step 2:** Implement the scene per the direction contract: textured rounded card planes from covers, deep-blue fog/gradient, soft rim light/glow, slow drift, cursor parallax and per-card tilt toward pointer, hover lift + label, click = camera glide into the card then `onOpen(href)`. Raycast hover/click maps to the matching HTML link; keyboard focus on a link highlights its 3D card. DPR cap 2 (1.5 when `pointer: coarse`); textures sized to on-screen size; run `probeFps` over the first 30 frames and fall back to CSS tier if `shouldDowngrade`. Canvas fades in over the static poster; poster stays as the LCP element.
- [ ] **Step 3:** Run tests → PASS. Check at desktop 1440×900 and mobile 390×844 in Chrome (Claude in Chrome): smooth, readable, no layout shift.
- [ ] **Step 4:** Commit `feat: WebGL constellation hero`.

### Task 10: Page motion and transitions

**Files:** Create `src/motion/page.ts`; modify `Base.astro`; Test `tests/e2e/motion.spec.ts`

**Interfaces:**
- Produces: `initPageMotion(): void` (GSAP + ScrollTrigger reveals on `[data-reveal]`, section entrances), Astro View Transitions between home card and case header (`transition:name="card-<slug>"`).

- [ ] **Step 1: Failing test:** content under `[data-reveal]` is visible (opacity 1) with JS disabled and with reduced motion; after scrolling to `#contact` with motion on, its heading has opacity 1 within 1.5 s; navigating home → case → back keeps scroll position near `#work`. Run → FAIL.
- [ ] **Step 2:** Implement with `transform`/`opacity` only; content visible by default (reveal state applied by JS, never CSS-hidden at rest). Reduced motion: fades only.
- [ ] **Step 3:** Run → PASS. Commit `feat: page motion and transitions`.

### Task 11: Quality gates, finish review, DESIGN.md, ship

**Files:** Create `tests/e2e/a11y.spec.ts`, `tests/unit/leak.test.ts`, `lighthouserc.json`, `DESIGN.md`, `.impeccable/design.json`; modify `.github/workflows/deploy.yml`, `README.md`

- [ ] **Step 1: Failing tests:** `leak.test.ts` scans every file in `dist/` (text and PDF via `pdftotext`) for the phone regex from Task 3 and for any `_private` path → none. `a11y.spec.ts` runs `@axe-core/playwright` on home, one case page, More, 404 → zero serious/critical violations. Lighthouse CI on home (mobile preset): performance ≥ 90, accessibility ≥ 95, CLS < 0.05. Run → fix until PASS.
- [ ] **Step 2:** Run `impeccable detect --json` on changed files, fix mechanical findings. Capture `.impeccable/review/desktop.png` (1440×900) and `mobile.png` (390×844) with motion settled; spawn the impeccable finish reviewer with the direction contract; apply its fix batch (max two rounds).
- [ ] **Step 3:** Have the impeccable documenter write `DESIGN.md` and `.impeccable/design.json` from the built site.
- [ ] **Step 4:** README: how to add a project (one md + images), how to run tests, and the list of `pendingFatma` placeholders (hero line, featured order, photo).
- [ ] **Step 5:** Commit, push, `gh run watch` until green, open the live URL in Chrome at desktop and mobile widths, and report the link to Mostafa.
