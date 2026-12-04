# Fatma Hazem portfolio: design

Date: 2026-12-04 · Status: draft for approval
Product truth lives in `PRODUCT.md`; this doc covers what we build and how.

## Intent

Fatma Hazem (UI/UX and Product Designer at 34ML, Cairo) needs a portfolio that gets her a full-time, mid-level role. The readers are hiring managers who give a portfolio a minute or two. Fatma loves animated, creative websites and asked Mostafa to "impress" her. So the site has two jobs at once: it must get a recruiter into her case studies fast, and the site itself must be a piece of craft that proves her taste.

Her strongest real work (34ML client projects) can only be described in words and linked, never shown. That makes the site's own design and motion part of the proof.

## Goals

- A recruiter sees her real work in the first viewport and opens a case study within seconds.
- A memorable, award-site-level hero: a WebGL scene of floating project cards in a deep-blue, glowing world.
- Smooth on an ordinary laptop and a mid-range phone. Nothing stutters.
- Easy contact from everywhere: email, LinkedIn, Behance.
- Easy to keep up to date: adding a project means adding one content file and its images.

## Non-goals

- Arabic version or RTL (English only; layout does not need to be RTL-ready).
- A CMS, blog, analytics dashboards, or contact form backend.
- Showing any 34ML client designs, screens or mockups.

## Anti-goals (failure even if it "works")

- A loading screen or intro that makes a recruiter wait.
- Jank, dropped frames, fans spinning, or a phone heating up.
- The WebGL scene hiding the work or the navigation behind a puzzle.
- A clone of tubaozkan.com. A is the reference for world and feel, not a template.
- Invented facts: metrics, testimonials, awards, client endorsements.

## Constraints

- Static site, hosted on GitHub Pages from Mostafa's GitHub (`mostafa7arafa`).
- `_private/` (CVs, job notes) is never committed. Her phone number is never published.
- Team projects (Ser El Sanaa, TAXICO, Resrvo) are credited as team work.
- `prefers-reduced-motion` gets a calm, complete version.
- Every link in the WebGL scene also exists as a real, keyboard-reachable HTML link.

## Approaches considered

1. **Static site + CSS 3D cards.** Light and accessible, but no real light, glass or depth. Recommended by Claude as the lighter path.
2. **Static site + WebGL (Three.js) hero.** Real 3D light and depth, the most "wow"; heavier, needs fallbacks. **Chosen by the user:** "we shall consider the wow from the beginning".
3. **Framer.** Fatma's own tool, editable by her; dropped because the code must live in GitHub and a custom build stands out more.

Visual direction: the user looked at award-winning portfolios grouped into four directions and chose **A** (tubaozkan.com): "top notch and easy to understand and the colors was pretty". Tovmach's energy was liked but its colors were not, and the user chose a single direction to keep the site coherent.

## What we build

### Stack (Claude's call, user approved WebGL)

- **Astro** (static output) with content collections: one Markdown/MDX file per project.
- **Three.js** for the hero scene only, loaded after first paint.
- **GSAP** (+ ScrollTrigger) for page motion; Lenis smooth scroll only if it keeps native feel (builder may drop it).
- **GitHub Actions → GitHub Pages** deploy.

### Pages

1. **Home**
   - **Hero, "the constellation":** a WebGL scene of floating cards in a deep-blue space with soft light. Most cards are her project covers; a few are text cards (About, Experience, Contact). Cards drift slowly, tilt and catch light toward the cursor (gyro or gentle auto-drift on phones). Hover lifts a card and shows its title and one line. Click: the camera glides into the card and the case study opens (View Transitions or a GSAP page transition).
   - Her name, title ("UI/UX & Product Designer") and one confident line sit in real HTML over the scene, readable instantly.
   - A visible plain fallback: "View all work" list and the contact links are always on screen, so nobody has to "play" to navigate.
   - **Below the hero (scroll):** Selected work (the case studies as large rows), Experience at 34ML (words + links), About (short bio, education, tools), Contact (big email, LinkedIn, Behance).
2. **Case study pages** (one per featured project): title, role, team or solo, year, tools; the problem; her process (research, flows, wireframes); key screens; what she learned; a "next project" link that keeps the flow going. Content and images come from her Behance pages, rewritten into a scannable structure. Long Behance boards are split into chosen screens, not pasted whole.
3. **More work:** the smaller Behance projects (E-learning, Ramadan tracker, Real estate landing, Header UI, ITI tasks) as a compact grid linking out to Behance.
4. **404** page in the same world.

### Featured case studies (first release)

Ser El Sanaa (team), TAXICO (team), Educational Dashboard, Resrvo (team), Book store. Order by strength; Claude's proposal is the order above (by Behance traction), to be confirmed with Mostafa once content is pulled.

### Experience at 34ML (words only)

Premium Card (site designed and built in Framer + app flows) → premiumcard.net · Knfrm (e-signature web pages) → knfrm.com · Lugmety (site built in Framer + app-revamp research) → lugmety.com · Argaam (competition and leaderboard feature; no link) · 34ML careers (Open Positions section) → 34ml.com/careers. Wording comes from her CV.

### Performance and fallbacks

- First paint is real HTML/CSS (name, title, links, a static poster of the scene). Three.js and textures load after, then fade in. No blocking loader.
- Budget: hero JS ≤ ~200 KB gzipped (Three.js tree-shaken + scene code); card textures as WebP/AVIF, sized for their on-screen size; device pixel ratio capped (about 1.5–2).
- Render loop pauses when the hero is off-screen or the tab is hidden.
- **Tiers:** no WebGL, low-power device (low `deviceMemory`/cores) or a failed frame-rate check → CSS 3D version of the same cards. `prefers-reduced-motion` → static composed cards, no drift, simple fades.
- Targets: Lighthouse performance ≥ 90 on mobile, CLS < 0.05, 60 fps hero on a mid-range laptop.

## Content work

- Pull each featured project's text and images from Behance through Claude in Chrome (her own public work, used at her request via Mostafa). This is its own build phase, done before the case-study pages. Store images in the repo, optimized.
- Case-study sections are **optional** (Claude's call): a section with no real source (for example "what she learned") is left out, never filled with invented text. Only title, cover, role line and key screens are required.
- Team projects: her part comes from the Behance credits and project text; where that is unclear, the page says "team project" and describes the team's work without claiming individual ownership (Claude's call), unless Mostafa or Fatma supply her exact role.
- Confirm with Mostafa before publishing: the bio wording, use of her Behance profile photo, and the CV download (see open decisions).

## Process from here

1. User approves this doc.
2. Implementation plan (superpowers:writing-plans).
3. Visual system through impeccable: palette, type, motion grammar inside the deep-blue world; direction contract recorded in the surface brief; finish review; DESIGN.md written from the built site.
4. Build, verify in the browser at desktop and mobile, push to GitHub, enable Pages.

## Left to the builder

- Exact palette, type faces and motion timings, within the chosen world and impeccable's rules (no category-default fonts).
- The scene's exact composition and camera moves, as long as the work is readable and the fallback links stay visible.
- Content wording, from real sources only.

## Decisions from the builder check

- **Repo:** public on Mostafa's GitHub (user: "ok make it public"), named `fatma-hazem` (Claude's pick, not objected to), served at `https://mostafa7arafa.github.io/fatma-hazem/`. Astro `base` = `/fatma-hazem`.
- **CV download:** yes (user). Claude makes a phone-free copy of the UI/UX CV (text truly removed, not covered) and shows it to Mostafa before publishing.
- **Fatma's answers (via Mostafa, 2026-12-04):** in Ser El Sanaa, TAXICO and Resrvo she was responsible for all the design and research (pages say: team project, Fatma led design and research). Nothing on Behance to hide. No results to mention for 34ML work. Show fatmahazem233@gmail.com. No favourite reference sites right now.
- **Still pending from Fatma:** top three projects, her one-line self-description, photo. Until then: featured order by Behance traction, hero line drafted from her CV profile and marked for her review, no photo.
- **Profile photo:** none in the first release (Claude's call); the About section works without one and a photo can be added later.
- **Domain:** a custom domain can be added later.
