# Makeover task list

Owner request (2026-12-06): a makeover of the whole public site: motion-led, parallax-rich, scroll-told, in the
spirit of Apple's product pages, keeping the editorial monochrome identity. Nothing is removed. Brief: the owner's
makeover prompt. Evidence: `docs/makeover/AUDIT.md`.

**Designs:** canvas "Portfolio makeover" — https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ. Every task below names
the board it builds (B00–B10) and links to it. The yellow note beside each board is the motion spec for that task
(what moves, triggered by what, how far); it is part of the task's "done when".

| Board | Link |
| --- | --- |
| B00 Design language | [#artboard-Main](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Main) |
| B01 Navigation + hero | [#artboard-Hero](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Hero) |
| B02A Products, one scene per project | [#artboard-WorkA](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-WorkA) |
| B02B Products, card stack | [#artboard-WorkB](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-WorkB) |
| B03 Case study | [#artboard-CaseStudy](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-CaseStudy) |
| B04 Experience | [#artboard-Experience](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Experience) |
| B05 Field log + event page | [#artboard-FieldLog](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-FieldLog) |
| B06 Engineering stack | [#artboard-Stack](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Stack) |
| B07A How I engineer, discipline → evidence | [#artboard-EngineerA](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-EngineerA) |
| B07B How I engineer, evidence tiles | [#artboard-EngineerB](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-EngineerB) |
| B08 Principles + education | [#artboard-About](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-About) |
| B09 Capabilities + contact | [#artboard-Finale](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Finale) |
| B10 Projects and Events pages | [#artboard-Pages](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Pages) |

Status: `todo` · `doing` · `done` · `blocked` (reason in the log) · `owner` (needs the owner).

## Decisions before building (owner)

| ID | Status | Question | Affects |
| --- | --- | --- | --- |
| Q1 | owner | Products: **A** one pinned scene per project (B02A) or **B** card stack / phone carousel (B02B)? | M2.2, M3.4 |
| Q2 | owner | How I engineer: **A** discipline → evidence panel (B07A) or **B** evidence tiles (B07B)? | M2.6 |
| Q3 | owner | JS budget: raise the 130 KB initial-JS limit (Claude proposes a number with reasons), or stay under it by loading section scenes on demand? | M1.10, every scene |
| Q4 | owner | Anything to change on any board (canvas comments welcome). | all |

## Loop protocol (every iteration)

1. Pick the first `doing` task, else the first `todo` in phase order 0 → 1 → 2 → 3 → 4. Never start a task whose
   decision (Q1–Q3) is still `owner`.
2. Set it to `doing`. Open its board and note on the canvas; read only the code it touches. AGENTS.md rules apply:
   schema-driven (layouts and copy in JSON, new UI = a registered component with a Zod props schema), tokens only,
   declarative actions, validation, source-agnostic.
3. Plan in a few lines (affected layers, transform owner, risks), implement the smallest complete change.
4. Verify: `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, `pnpm test:e2e`, `pnpm ux:check`, plus
   `pnpm test:api` and `pnpm test:e2e:dashboard` when content schemas or the dashboard change. Screenshots at 390 and
   1440 px compared with the board; a scroll-motion sheet (frames at 0 / 25 / 50 / 75 / 100 % of each scene); a
   reduced-motion screenshot. Headless Chromium only, stated as such.
5. Review the diff, update `CHANGELOG.md`, set the task to `done`, one log line.
6. Commit (`M<id>: <title>`), push to `claude/website-makeover`. **Never push to `main`.** The owner reviews on the
   Vercel preview of the branch.
7. When no task is left: run everything once more, write the owner summary (phase 4).

Global "done when" for every scene task: matches its board at 390 and 1440 px; follows its motion note; no
sideways overflow at 320–1440 px; text at full contrast throughout its animation (masked reveal, no pale start);
reduced motion = static and complete; keyboard reachable with visible focus; anything only on hover also works on
focus and tap; 0 axe violations; nothing that existed is gone.

## Phase 0 — Fixes that should not wait for the makeover

| ID | Status | Board | Task | Done when |
| --- | --- | --- | --- | --- |
| M0.1 | todo | B05 | **Events open from home.** Add the `onEventOpen` action to the home field log (`config/pages/home.json`), as `/events` has | e2e: clicking an event title on home opens its event page |
| M0.2 | todo | B03, B05 | **Ambient video.** Case-study and event covers: no browser controls, muted loop, plays only while visible, one accessible pause button (≥44 px, labelled), poster under reduced motion | e2e: no `controls`; pause works by mouse and keyboard; reduced motion shows the poster |
| M0.3 | todo | B06 | **Tablet overflow.** Stack tiles stay inside the grid at 768 px | `ux:check` layout guard: 0 px sideways scroll at 320/360/390/768/1024/1440 |
| M0.4 | todo | B01 (nav), B09 | **Cursor on dark surfaces** (pop-ups, contact): readable, never a dark dot over text | screenshot of the capability pop-up with the cursor over text |
| M0.5 | todo | — | **Phone details from the audit:** project-drawing labels overlap; capability arrow touches the text; Education's stray dot and line | screenshots at 390 px, no overlaps |

## Phase 1 — Foundation (B00)

| ID | Status | Board | Task | Done when |
| --- | --- | --- | --- | --- |
| M1.1 | todo | B00 | **Type scale:** 8 styles (Display, Title, Heading, Subhead, Lead, Body, Small, Label) as tokens in `config/theme.json` → CSS variables, fluid for the three large ones; migrate every block | type-style audit ≤ 14 combinations (today 60); no text under 11 px (today ~300 elements) |
| M1.2 | todo | B00 | **Spacing scale and section rhythm** (8 px base; section padding 128/72 px; gutters 61/20 px) as tokens | every section uses the tokens; screenshot sheet shows even rhythm |
| M1.3 | todo | B00 | **Motion tokens:** durations (120/220/360/700 ms), easings, depth multipliers (0.6 / 1 / 1.15, media scale 1.06→1) in `theme.json` | no raw durations or easings left in CSS outside the token layer |
| M1.4 | todo | B00 note | **Engine: multi-stop keyframes** (e.g. `0:…, .2:…, .6:…, 1:…`), backwards compatible with today's three values | unit tests for sampling; existing scenes unchanged (screenshot diff) |
| M1.5 | todo | B00 note | **Engine: scrubbed pinned scenes:** a registered `pinned_scene` (sticky track of N svh) whose layers follow scroll 1:1 (no smoothing lag); depth layers keep soft damping 0.16–0.2 | scene progress is exact at 0/50/100 %; no "swimmy" lag (measured settle time ≤ 1 frame for scrubbed layers); native scroll untouched |
| M1.6 | todo | B00 note | **Engine: phone depth:** per-layer opt-in strength 0.6 below 600 px (today 0.26 for all) | phone motion sheet shows visible depth on opted-in layers only |
| M1.7 | todo | B00 | **Primitives:** masked line reveal (full contrast), count-up number (once, on view), odometer digits | used by B01/B02/B04/B08; reduced motion shows final state |
| M1.8 | todo | B00, B10 note | **Preview card:** hover/focus/tap card (image or film, one line, key fact), 480 px, follows the cursor with 120 ms lag, flips at the screen edge, never covers the row text; loaded only for fine pointers | e2e: appears on hover and focus; tap on touch opens the item; no layout shift |
| M1.9 | todo | B00 | **Frames:** browser/device frame primitive for films and screenshots (shared with M0.2) | used on B02, B03, B05, B10 |
| M1.10 | blocked | B00 | **JS budget** per Q3: lazy-load scene chunks per section and/or the agreed new limit in `ux:check` | `ux:check` passes with the agreed budget |
| M1.11 | todo | B01 | **Navigation:** translucent bar, current section name, 2 px progress line; phone menu button (44 px) | matches B01 nav at both sizes; section name updates while scrolling |

## Phase 2 — Home sections, top to bottom

| ID | Status | Board | Task | Done when |
| --- | --- | --- | --- | --- |
| M2.1 | todo | B01 | **Hero:** pinned 180 svh: statement lines rise, portrait separates from its plates, hero scales to 0.92 while Products slides up over it as a sheet; phone 120 svh | motion sheet matches the B01 note |
| M2.2 | blocked | B02A or B02B | **Products** per Q1. A: one pinned scene per project (title, framed film, outcome, count-up result, next title pushes in; index rail). B: card deck dealt by scroll; phone carousel with snap | matches the chosen board; works with 1 and with 4 projects (fixture) |
| M2.3 | todo | B04 | **Experience:** pinned 60 svh per role, odometer year, role cards slide in with depth, metrics as stat chips, progress list; phone: stacked cards with sticky year | motion sheet matches B04; story overlay still opens |
| M2.4 | todo | B05 | **Field log:** whole card is a link; photo scales on hover; moments slide up over it; staggered entry | matches B05 top half; works with sparse events (no moments, no photo) |
| M2.5 | todo | B06 | **Stack:** category bands at three depths, filter chips, "used in" side card that lights up projects; phone 2 columns + horizontal chips. Content: optional one-line note per `usedIn` entry (schema + dashboard field) | matches B06; dashboard edits the note; old content without notes still valid |
| M2.6 | blocked | B07A or B07B | **How I engineer** per Q2, from today's disciplines/highlights data (no new content needed) | matches the chosen board; right with 1 project and with 4 (fixture) |
| M2.7 | todo | B08 | **Principles:** pinned 240 svh, tabs advance with scroll (click still works), masked statement swap, facet cards. **Education:** pinned 120 svh, odometer years, chapters cross with depth | matches B08; tab buttons keep ARIA behaviour |
| M2.8 | todo | B09 | **Capabilities:** rows open on hover/focus/tap with one line + related work + "Discuss a project". Content: optional related projects per service (schema + dashboard field) | matches B09 top; keyboard opens rows |
| M2.9 | todo | B09 | **Contact finale:** scrubbed darkening, word-by-word headline reveal, grid at 0.6×, magnetic actions (≤ 8 px, fine pointer only) | matches B09 bottom |

## Phase 3 — Detail pages and subpages

| ID | Status | Board | Task | Done when |
| --- | --- | --- | --- | --- |
| M3.1 | todo | B03 | **Case study:** framed cover film with media depth, stat row with count-up, sticky contents rail, architecture planes separating in a pinned 220 svh scene beside the active chapter, expandable decision cards, next-project teaser | matches B03 at both sizes; existing case-study e2e still pass |
| M3.2 | todo | B05 | **Event page:** cover with depth, challenge / built columns, moments timeline whose line draws on scroll, links; empty fields left out | matches B05 bottom; a sparse event still looks complete |
| M3.3 | todo | B00 (no own board) | **Pop-ups in the new language:** experience story and capability overlays get the type scale, masked reveals, frames | screenshot review with the owner (not drawn on the canvas) |
| M3.4 | blocked | B10 (+ Q1) | **Subpages:** Projects and Events pages lay out well with one item (full-width feature) and with many (list + preview card); About, Experience, Contact pages reuse the home scenes | matches B10; fixture with 4 projects and 3 events |
| M3.5 | todo | B10 note | **Page transitions:** the title carries over from list to detail (shared-element morph, 450 ms); none under reduced motion | e2e: navigation still works with Back/Escape |

## Phase 4 — Polish and handover

| ID | Status | Board | Task | Done when |
| --- | --- | --- | --- | --- |
| M4.1 | todo | all | **Reduced-motion pass** on every scene | sheet of every page with reduced motion |
| M4.2 | todo | all | **Phone pass** (320–390 px, touch): every hover has a tap/focus equivalent; no pins on very short screens | sheets at 320 and 390 |
| M4.3 | todo | all | **Performance:** 60 fps on scroll (frame timing), LCP < 2.5 s, CLS < 0.1, INP < 200 ms, JS within budget | numbers in the log |
| M4.4 | todo | all | **Accessibility:** axe 0, contrast during animation, keyboard paths, pause controls | `ux:check` + manual keyboard pass logged |
| M4.5 | todo | all | **Handover:** before/after sheets for every page, list of [placeholders] to fill in the dashboard, what to test on a real phone | owner has the summary |

## Not on the canvas yet (built from the design language, shown to the owner as screenshots)

Experience-story and capability pop-ups (M3.3), the 404 page, the footer, page headers of About / Experience /
Contact. If the owner wants boards for these first, add them before M3.

## Content the owner fills in the dashboard (not code)

SynthGraph outcome (currently test text) and headline result; Hack-Nation event notes, moments and photos (its cover
is a SynthGraph screenshot); SynthGraph cover-video alt text; optional one-line "how" notes for stack usage (M2.5) and
related projects for capabilities (M2.8).

## Log

- 2026-12-06: audit (`docs/makeover/AUDIT.md`) and canvas B00–B10 done; this list maps every task to a board. Waiting
  for Q1–Q3.
