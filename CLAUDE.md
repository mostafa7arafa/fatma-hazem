# Fatma Hazem: portfolio website

Personal portfolio site for **Fatma Hazem Ahmed**, UI/UX and Product Designer at 34ML (Cairo). Built by Mostafa (her teammate) with Claude.

## Goal
A creative, animated, artistic portfolio that still feels light and smooth in the browser. It must show the craft of someone obsessed with design, and help her land a full-time mid-level UI/UX or Product Designer role.

## Context sources
- `_private/` holds her two CVs and job-hunt notes. It is **gitignored**: never commit it, and never copy her private notes into the site. Her phone number stays off the site until Mostafa asks to add it (it is already on her CV).
- Behance: https://www.behance.net/fatmahazem1 . Plain fetch/curl gets 403; read it through Claude in Chrome (works).
- LinkedIn: https://www.linkedin.com/in/fatma-hazem-38221b240

## Content rules
- Use only real facts from her CV, Behance, and what the user confirms. Never invent clients, metrics, testimonials or quotes.
- Key work: Premium Card (web + app), Knfrm, Lugmety (web + app research), Argaam leaderboard, 34ML careers page.
- Refer to her as Fatma / she.

## Design workflow
- Design decisions go through the `impeccable` skill: product truth in `PRODUCT.md`, visual system in `DESIGN.md`.
- Planning goes through superpowers: specs in `docs/superpowers/specs/`, plans after the spec is approved.
- Performance is a requirement, not a polish step: zero layout shift, respect `prefers-reduced-motion`, lazy-load images below the fold, no WebGL or heavy animation libraries (total client JS ≤ 30 KB gzipped).

## Git
- Remote: Mostafa's personal GitHub (account `mostafa7arafa`). Commit and push only when asked.
