# Makeover audit

Date: 2026-12-06. Live site `abinashanand.de` (main at `dd9943c`), measured in headless Chromium through Playwright
(not a physical device). Brief: the owner's makeover prompt (motion-led, parallax-rich, Apple-grade refinement of the
existing editorial look; nothing removed).

## Method

- Every page (`/`, `/projects`, `/about`, `/experience`, `/contact`, `/events`, a case study, an event page) and the
  pop-ups (experience story, capability) captured at 390 and 1440 px, full page and screen by screen while scrolling
  slowly, plus hover on a project row and a reduced-motion pass.
- Overflow at 320, 390, 768, 1024 and 1440 px: page scroll width and every element outside the viewport that no
  ancestor clips.
- Type styles: every element with its own text, grouped by family, size, weight, tracking and case.
- Motion: scroll layers, scenes and reveal elements per page; the engine's source (`src/useParallaxEngine.ts`) and
  history (`MOTION_SYSTEM.md`).
- Web vitals on a 390 px viewport (LCP, CLS from `PerformanceObserver`), and the JS budget from `pnpm ux:check`.

## Measurements

| What | Result |
| --- | --- |
| Horizontal overflow | **768 px: the page scrolls 2 px sideways** (stack-wall tiles at −16 px). 320, 390, 1024, 1440: none. |
| Vertical layout | No clipped or overlapping content found. Large empty bands: under the project list (one project in a track sized for several), after Education on desktop. |
| Type styles | **60 distinct styles**, all Inter: ~30 sizes from 7 to 137 px, 9 tracking values. About **300 text elements at 7–9 px**. Headline sizes in use: 136.8, 92, 89.3, 83.5, 76.3, 72, 64, 57.6, 56, 49, 44, 34, 32, 31.7, 30 px. |
| Motion inventory | Scroll layers: home 91, about 43, contact 21, projects 6, **experience 0, events 0**, event page 0. |
| Phone parallax | The engine scales every layer to **26 % strength below 600 px** (66 % below 1100 px): on phones the depth is barely visible. |
| Keyframes | Three per layer (enter, middle, exit), smoothstep, plus damping. Multi-step scenes (reveal → hold → transform → leave) are not expressible. |
| Web vitals (390 px) | Home LCP 0.77 s, CLS 0; case study LCP 0.53 s, CLS 0. Good. |
| Initial JS | 129.7 KB gzip of a 130 KB budget: **no headroom**. |
| Reduced motion | Correct: static, complete layout, content visible. |
| Accessibility | `pnpm ux:check`: 0 axe violations (WCAG 2.0/2.1 A + AA). Mid-animation headings start pale grey (contrast drops while revealing). |

## Working, but broken or missing

1. **Events cannot be opened from home.** The home field log has no `onEventOpen` action (only `/events` has it), so
   the title is not a link and only "Live ↗" leads anywhere.
2. **Case-study cover video shows the browser's player controls** (`controls` on `Media` in `CaseStudyView` and
   `EventDetailView`).
3. **Tablet overflow** of 2 px at 768 px (stack wall).
4. **Project row hover**: the round "OPEN" button covers the summary text ("…traceable gr", "…under").
5. **Project row on phones**: the drawing's three labels overlap; category and year are squeezed beside them.
6. **Capabilities on phones**: the ↗ touches the text; long titles wrap unevenly.
7. **Custom cursor** stays dark on dark pop-ups (visible as a black dot over the capability text).
8. **Education (desktop)**: a stray dot and line on the right; long empty band before Capabilities.

## Content gaps (dashboard, owner)

- SynthGraph outcome is test text ("kldsjlf…"), live under the title; headline result "100% data capture" reads like a
  test value.
- Hack-Nation event: no challenge, notes or moments, so its page is title + metadata + one link; its cover is a
  SynthGraph screenshot captioned FounderX.
- SynthGraph cover video has no alt text.

## Section by section

Message = what the section should leave the visitor with. Now = how it is presented today.

| Section | Message | Now | Works | Weak | Makeover opportunity |
| --- | --- | --- | --- | --- | --- |
| Navigation | Where am I, where can I go | Thin bar, 3 links + Contact, top progress line | Clean, quiet | No section awareness; flat | Translucent bar, current section, progress |
| Hero | Who I am and what I do | Huge uppercase statement, portrait with offset plates, grid | Strong type, portrait depth | Static after first screen; one idea split across title + summary | Pinned intro: statement reveals line by line, portrait plane separates, scales into the next section |
| Products (list) | Things I built and shipped | Numbered rows with title, category, drawing; hover slides summary | Editorial rows | One project leaves a long empty track; hover is weak; no media | Each project a cinematic moment: framed cover film, outcome, a counting number; generous hover preview in lists |
| Case study | How I think and build | Overlay: cover, result, contents, problem, 3D layer stack + chapters, decisions, learnings | Rich, well structured; 3D stack | Cover video with controls; long text runs; decisions are plain lists | Stack separates with scroll; decisions as expandable cards; results as stat callouts; next-project teaser |
| Experience | What I owned, year by year | Sticky year column + entry; steps by scroll | Clear, scroll-stepped | No depth (0 layers); metrics small; feels like a list | Pinned scrubbed timeline: years roll, cards slide in with depth, metrics as chips |
| Field log | I build in public, under pressure | Rows; hover card with image | Hover card exists | Not clickable on home; small card; event page thin; no motion | Photo cards; moments on hover/tap; rich event page that still looks right with sparse content |
| Stack | The tools, and where I used them | Tile wall assembling on scroll; hover shows usage | Assembly motion is distinctive | 2 px overflow at 768; dense; small labels | Depth layers by category; tap a tool to light up its projects; filter |
| How I engineer | Evidence for each discipline | Matrix: disciplines × projects, filled/empty squares | Honest evidence model | With one project: a lonely column of squares; tiny header; meaning unclear | Reinvent (discipline → evidence panel, or bento tiles), right for 1 or 10 projects |
| Principles | How I think about building software | Sticky split: tab list + big statement + four facets | Strong statement type | Tabs change by click only; pale start | Tabs advance with scroll; statement morphs; facets as small cards |
| Education | Where I studied | Two chapters with large years | Big numerals | Dot/line artefact; empty band | Rolling years, parallax between chapters |
| Capabilities | What I can own end to end | Large uppercase rows → dark capability pop-up | Bold rows; pop-up reads well | Rows start pale; phone arrows; no preview | Rows expand on hover/tap with a line and related work |
| Contact | Let's talk | Dark finale, huge headline, email + booking | Strong finale | Headline starts pale; static grid | Type reveal, magnetic actions, depth in the grid |
| Subpages | Same, focused | Page header + the home block | Consistent | Projects/Events pages very empty with one item; no motion on Experience/Events | Same language as home, layouts that fill well with few items |

## Motion today, and what the makeover needs from it

- One shared scroll engine (`src/useParallaxEngine.ts`): per scene a 0→1 progress, layers with x/y/scale/opacity/
  rotate/blur keyframes (enter, middle, exit), phase, damping, pointer depth, magnetic targets; one rAF loop; native
  scroll (plus a narrow, owner-approved dampening of extreme wheel flicks).
- History to respect: a 2026-10-04 pass with slow damping (0.08) made scrolling feel "swimmy"; it was compressed to
  0.13–0.2 on 2026-11-05. Structural layers travel at most 60 px. Home is budgeted at 12 desktop screens.
- What Apple-style scenes need that the engine lacks:
  1. **Multi-stop keyframes** (e.g. 0, .2, .6, 1) for reveal → hold → transform → exit.
  2. **Scrubbed scenes without lag** (damping ≈ 1) inside pinned tracks, separate from softly damped parallax, so
     depth increases without the swimmy feel.
  3. **Phone strength** raised from 26 % with per-layer opt-in, so phones get depth that is designed for them.
  4. **Counters and line-by-line text reveals** driven by scene progress.
- JS budget: the makeover will not fit in 0.3 KB. Options: lazy-load scenes per section, remove dead code, or raise
  the budget (owner decision, with numbers).

## Constraints carried into the design

AGENTS.md rules (schema-driven JSON, tokens, declarative actions, validation, source-agnostic), native scrolling,
one animation loop, transform/opacity only, WCAG AA with full-contrast text during motion, reduced motion = calm
static layout, a pause control for video longer than 5 s, phone-first scenes, no sideways overflow, nothing removed.
