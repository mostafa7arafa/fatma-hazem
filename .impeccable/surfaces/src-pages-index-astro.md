---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/layouts/Base.astro"]
---

# Home surface

Mode: Experience. Audience: hiring managers and design leads, one to two minutes, laptop first, phone from LinkedIn. Job: get them into a case study within seconds, then to email, LinkedIn or the CV. Proof: her five featured Behance case studies (real covers and screens) and 34ML work in words with live links only. Constraints: no 34ML designs, no phone number, no invented claims; reduced-motion and no-WebGL tiers are complete versions, not apologies.

Build path: code-led (direction pinned whole; no decision round).

## Direction contract

THESIS: The portfolio is a night sky you can navigate: her real project covers hang as lit cards in a deep-blue space, and touching one is opening it. Refuses the category default of a big-name hero over a three-column thumbnail grid.

OWN-WORLD: Drenched ultramarine. Ground is deep night blue (oklch ~0.20 0.09 268), never near-black; mid-field indigo, a periwinkle glow light, and one warm apricot spark used only for focus, hover lift and the active card. Cards are lit panes with a soft offset shadow pooled in blue below them; no glass, no gradient text. Type: Bricolage Grotesque variable (display, tight optical size, -0.03em) against Hanken Grotesk (text). Underlines with generous offset, periwinkle selection, a themed caret and focus ring.

STORY: The visitor learns in one look who she is (name, "UI/UX & Product Designer", one line), sees that the work is the navigation, opens Ser El Sanaa or another case study, scrolls for 34ML experience and how she works, and leaves through email, LinkedIn or the CV.

FIRST VIEWPORT: Full-bleed blue field. Floating cards fill the right two thirds and spill behind the edge, at varied depths, covers readable at the nearest card (about 22vw wide on desktop). Lower left, in HTML: her name set large (clamp to max 6rem), title and hero line beneath, then a row of contact links and "Download CV". Top bar: her monogram left, "Work", "Experience", "About", "Contact" right. A visible "View all work" list link sits under the hero line. Mobile: cards stack into a slow vertical drift above the name block.

FORM: seed: none (pinned) — the user chose direction A: "A was also top notch and easy to understand and the colors was pretty". Signature interaction: cursor (or gyro, or slow auto-drift) tilts the constellation; hover lifts a card toward the camera with its title and one line; click glides the camera into the card and the case study opens with the cover as the shared element. Motion grammar: slow drift, exponential ease-out on every arrival, one orchestrated entrance; content is visible before any motion starts.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
