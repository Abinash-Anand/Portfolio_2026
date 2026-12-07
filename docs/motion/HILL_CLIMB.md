# Motion hill climb

How the site's motion is tuned (owner request, 2026-12-07): small changes, each one compared against the current
site, the better one kept. Additive on the locked baseline (`BASELINE.md`): a round changes token values, never removes
anything.

## One round

1. **Candidates.** `config/motion-variants.json` lists 3 to 5 variants. Each one changes **one thing**: a few motion
   tokens (`motion.duration.*`, `motion.ease.*` in `config/theme.json`). The schema (`src/schema/motionVariants.ts`)
   only accepts tokens the theme already has, with values in the theme's own grammar.
2. **Hard rules.** Every variant must pass what the current site passes:
   - `UX_CHECK_VARIANT=<id> pnpm ux:check` (after `pnpm build`):
     - Layout at 320 to 1440 px with no overflow or overlap.
     - Axe at 1440 and 390 px.
     - Reduced motion, with no endless animation.
     - No long tasks.
     - JS budget.
   - A variant that fails is dropped before the owner sees it.
3. **Clips.** `node scripts/motion-clips.mjs` records the same journeys with the current site (A) and each variant,
   then renders side-by-side films (`test-results/motion-clips/*-a-vs-<id>.mp4`):
   - *interactions*: capability rows, navigation, stack tiles and filter chips.
   - *entrances*: a fresh page and a steady scroll.
4. **Live.** Any build of the site takes `?variant=<id>` (kept for the tab; `?variant=off` resets). A badge in the
   corner names the active variant. The variant code is only downloaded when a variant is asked for. This lets the
   owner try a variant on a real phone through the branch's preview deployment.
5. **Owner picks.** For each comparison: A, the variant, or "no difference". Only the owner decides: feel can't be
   measured, only compared.
6. **Keep the winners.** Copy the winning values into `config/theme.json`, note them in `CHANGELOG.md` and in the
   round log below, then write the next round's candidates. A dimension whose variant lost in both directions is done.
7. **Stop** when a round produces no winner.

## Order of dimensions

These go from what affects everything to the details:

1. Timing and easing.
2. Parallax depth and smoothing.
3. Scroll pacing (pin lengths).
4. Micro-interactions.
5. Choreography (order and stagger).
6. Phone feel.

## Rounds

### Round 1: timing and easing (2026-12-07)

Current: `quick` 220 ms, `base` 360 ms, `reveal` 700 ms, `stagger` 60 ms, ease-out `cubic-bezier(0.16, 1, 0.3, 1)`.

| Variant | Change | Hard rules | Owner |
| --- | --- | --- | --- |
| B Snappier hovers | quick 150, base 260 | passed | |
| C Calmer entrances | reveal 950, stagger 90 | passed | |
| D Brisker entrances | reveal 520, stagger 40 | passed | |
| E Gentler curve | ease-out `cubic-bezier(0.28, 0.11, 0.32, 1)` | passed | |

Hard rules: A and every variant passed `ux:check` with no findings (45 layouts, 18 route and viewport runs; JS
124.9 KB). Films: `scripts/motion-clips.mjs` (each page segment synced on both sides). Review page sent to the owner
2026-12-07; the branch preview takes `?variant=`.

## UI/UX pass (owner spec, 2026-12-07)

The owner's spec replaces round 1's candidates. Tokens: one ease-out `cubic-bezier(0.22, 1, 0.36, 1)`; micro
150 ms, quick 180 ms, base 360 ms, reveal 500 ms; sharp corners everywhere (`radius` sm, frame and sheet 0; `round` stays
for dots).

| # | Section | Baseline | Pass 1 | Change |
| --- | --- | --- | --- | --- |
| 1 | Navbar | 22 | 24 | CONTACT is a hairline-boxed button |
| 2 | Hero | 19 | 25 | Availability line, "See the work" and "Book a conversation" under the summary; short laptops: title and portrait scale with height (fixes the location label under the navbar at 768 px and less, a baseline bug) |
| 3 | Products | 23 | 25 | One proof link per project (code first) beside "View case study"; frames now sharp |
| 4 | Experience | 21 | 23 | The waiting card reads "period · company" in full (was half covered); phone cards show the period once |
| 5 | Stack | 19 | 23 | Tiles settle while entering and then hold (before, they drifted and faded again above the middle of the screen); bounds test keeps ≤60 px, ≥0.2 opacity |
| 6 | How I engineer | 15 | 23 | No "evidence to come" box: a discipline without written evidence links the projects it was practised in (`taggedLabel`, JSON); desktop stage starts under the navbar (removes the empty band) |
| 7 | About (principles, education) | 20 | 22 | Pinned principles stage starts under the navbar like "How I engineer" (no empty band) |
| 8 | Capabilities | 18 | 20 | Sideways drift ±40 → ±12 px: titles keep one left edge while read (spec: subtle depth only) |
| 9 | Contact + footer | 25 | 26 | LinkedIn and GitHub are 44 px hairline buttons (were 21 px text links) |
| 10 | /projects | 22 | 25 | Summary and "View case study" always visible on desktop rows (were opacity 0 until hover, never on keyboard focus) |
| 11 | Case study / event page | 25 | 27 | Cover proof links (code, live, notes) as 44 px hairline buttons |

Pass 2 (best-first, lowest scores first):

| Section | Pass 1 | Pass 2 | Change |
| --- | --- | --- | --- |
| Capabilities | 20 | 23 | Desktop rows carry their one line (no hover needed to learn what a capability means); hover adds "Discuss a project" |
| Navbar | 24 | 26 | Takes the tone of the section under it: dark over the contact section (was a pale band); open menu stays light |
| /projects | 25 | 26 | Shorter tracks between stacking rows on desktop (68 → 44 svh): less blank screen |
| Case study | 27 | 28 | Bug: the headline result showed at 14 px grey (label rule caught the count-up); now the heading size |
