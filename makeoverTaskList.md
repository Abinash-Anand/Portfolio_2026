# Makeover task list

Owner request (2026-12-06): a makeover of the whole public site, motion-led and parallax-rich in the spirit of
Apple's product pages, keeping the editorial monochrome identity. Nothing is removed. The owner approved the designs
on the canvas **"Portfolio makeover"**: https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ. Audit:
`docs/makeover/AUDIT.md`.

**How this file works.** The [index](#index) lists every task. Each task section below is self-contained: open it and
it tells you which board to build (with a link), the motion spec, which files exist today, what to build, which
content it uses, and when it is done. [Shared context](#shared-context) holds what every task needs (tokens, engine,
file map, checks); read it once per session.

**Scope (owner, 2026-12-06): website frontend only.** No changes to the dashboard (`admin/`), the API (`apps/api/`)
or the shared content schema (`src/schema/content.ts`); designs use the content fields that exist today.

Status: `todo` · `doing` · `done` · `blocked` (reason in the log) · `owner` (needs the owner).

## Decisions

| ID | Decision | Why |
| --- | --- | --- |
| Q1 | **Products = option A**, one pinned scene per project ([B02A](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-WorkA)). Option B ([B02B](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-WorkB)) stays on the canvas as an alternative, not built. | The owner approved the canvas without picking; A is the most cinematic and suits 1–5 projects. Owner can switch before M2.2 starts. |
| Q2 | **How I engineer = option A**, discipline → evidence ([B07A](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-EngineerA)). B ([B07B](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-EngineerB)) not built. | Reads well with 1 project or 10; uses today's data unchanged. Owner can switch before M2.6. |
| Q3 | **JS budget:** keep the 130 KB initial-JS limit by loading each section's scene code when it nears the viewport. If that is not enough, propose a new limit with numbers (owner decides). | No budget change without the owner. |

## Index

| ID | Task | Board | Depends on | Status |
| --- | --- | --- | --- | --- |
| [M0.1](#m0-1) | Events open from home | B05 | — | done |
| [M0.2](#m0-2) | Ambient video (no controls, pause button) | B03, B05 | — | done |
| [M0.3](#m0-3) | Tablet overflow in the stack wall | B06 | — | done |
| [M0.4](#m0-4) | Cursor readable on dark surfaces | B09 | — | done |
| [M0.5](#m0-5) | Phone glitches from the audit | — | — | done |
| [M1.1](#m1-1) | Type scale tokens + migration | B00 | — | done |
| [M1.2](#m1-2) | Spacing scale + section rhythm | B00 | M1.1 | done |
| [M1.3](#m1-3) | Motion tokens | B00 | — | done |
| [M1.4](#m1-4) | Engine: multi-stop keyframes | B00 | — | done |
| [M1.5](#m1-5) | Engine: pinned scrubbed scenes | B00 | M1.4 | done |
| [M1.6](#m1-6) | Engine: depth on phones | B00 | M1.4 | done |
| [M1.7](#m1-7) | Reveal, count-up and odometer primitives | B00 | M1.3 | done |
| [M1.8](#m1-8) | Preview card | B00, B10 | M1.3 | done |
| [M1.9](#m1-9) | Browser/device frame | B00 | M0.2 | done |
| [M1.10](#m1-10) | Load scene code on demand (JS budget) | B00 | M1.5 | done |
| [M1.11](#m1-11) | Navigation | B01 | M1.1, M1.3 | done |
| [M2.1](#m2-1) | Hero | B01 | M1.5, M1.7 | done |
| [M2.2](#m2-2) | Products, one scene per project | B02A | M1.5, M1.7, M1.9 | done |
| [M2.3](#m2-3) | Experience | B04 | M1.5, M1.7 | done |
| [M2.4](#m2-4) | Field log | B05 | M0.1, M1.8 | done |
| [M2.5](#m2-5) | Engineering stack | B06 | M0.3, M1.8 | done |
| [M2.6](#m2-6) | How I engineer | B07A | M1.1 | done |
| [M2.7](#m2-7) | Principles + education | B08 | M1.5, M1.7 | done |
| [M2.8](#m2-8) | Capabilities | B09 | M1.7 | done |
| [M2.9](#m2-9) | Contact finale | B09 | M1.5, M1.7 | done |
| [M3.1](#m3-1) | Case study | B03 | M1.5, M1.7, M1.9 | done |
| [M3.2](#m3-2) | Event page | B05 | M0.2, M1.9 | done |
| [M3.3](#m3-3) | Pop-ups (experience story, capability) | B00 | M1.1, M1.7 | done |
| [M3.4](#m3-4) | Projects and Events pages, other subpages | B10 | M2.2, M2.4 | done |
| [M3.5](#m3-5) | Page transitions | B10 | M3.4 | done |
| [M4.1](#m4-1) | Reduced-motion pass | all | phase 3 | done |
| [M4.2](#m4-2) | Phone pass | all | phase 3 | done |
| [M4.3](#m4-3) | Performance pass | all | phase 3 | done |
| [M4.4](#m4-4) | Accessibility pass | all | phase 3 | done |
| [M4.5](#m4-5) | Handover to the owner | all | M4.1–M4.4 | done |

## Loop protocol (every iteration)

1. Pick the first `doing` task, else the first `todo` in index order whose dependencies are `done`.
2. Set it to `doing`. Read its section here, open its board, read only the files it names.
3. Plan in a few lines (affected layers, which element owns each transform, risks); build the smallest complete change.
4. Verify (see [Checks](#checks)), compare screenshots with the board at 390 and 1440 px, make a motion sheet.
5. Review the diff, update `CHANGELOG.md`, set the task to `done`, add one log line.
6. Commit `M<id>: <title>` and push to `claude/website-makeover`. **Never push to `main`.** The owner reviews on the
   branch's Vercel preview.
7. When no task is left: everything once more, then [M4.5](#m4-5).

---

## Shared context

### Boards

| Board | Link | Covers |
| --- | --- | --- |
| B00 | [Design language](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Main) | type, colour, spacing, motion tokens, card family |
| B01 | [Navigation + hero](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Hero) | nav bar, hero scene, sheet transition into Products |
| B02A | [Products, one scene per project](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-WorkA) | home Products section |
| B03 | [Case study](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-CaseStudy) | case-study overlay |
| B04 | [Experience](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Experience) | experience timeline |
| B05 | [Field log + event page](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-FieldLog) | events list, event overlay |
| B06 | [Engineering stack](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Stack) | stack wall |
| B07A | [How I engineer](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-EngineerA) | engineering matrix replacement (clickable board) |
| B08 | [Principles + education](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-About) | principles, education |
| B09 | [Capabilities + contact](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Finale) | services list, contact |
| B10 | [Projects and Events pages](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Pages) | subpages with few items, preview card, page transitions |

Each board shows desktop (1440) on the left and phone (390) on the right. The yellow note beside it is that
section's motion spec; each task below repeats it.

### Design tokens (from B00, go into `config/theme.json`)

- **Type (Inter only, nothing under 11 px):** Display clamp(56px, 9vw, 136px) / 500 / −6 % / uppercase where used
  today · Title clamp(44px, 6vw, 84px) / 500 / −5 % · Heading clamp(32px, 3.4vw, 56px) / 500 / −4 % · Subhead 24–28 px
  / 500 / −2 % · Lead 20–22 px / 400 / line 1.35 · Body 17 px / 400 / line 1.55 · Small 14 px / line 1.45 · Label 11 px
  / 500 / +12 % / uppercase.
- **Colour (unchanged):** paper #f4f4f0, surface #ecece7, sunken #e9e9e3, line #d8d8d2, muted #686863, dark #1d1d1b,
  ink #111111. On dark: text #f4f4ef, secondary #a4a49e / #d6d6d1, lines #383836.
- **Spacing:** 8 px base (8, 16, 24, 32, 48, 64, 96, 128). Section padding 128 px desktop / 72 px phone. Gutter
  61 px desktop / 20 px phone. Touch targets ≥ 44 px.
- **Motion:** micro 120 ms (press) · quick 220 ms (hover, underline, cross-fade) · base 360 ms (expand, preview card)
  · reveal 700 ms (masked lines, 60 ms stagger) · ease-out cubic-bezier(.16, 1, .3, 1) · ease-in-out
  cubic-bezier(.65, 0, .35, 1) · depth multipliers back 0.6×, text 1×, media 1.15× with scale 1.06 → 1.
- **Cards:** preview card (1 px ink border, shadow 0 24 48 rgba(17,17,17,.14), image or film on top), stat tile (dark
  for the headline number, outlined for the rest), row (index · title · arrow, ink top rule), chip (1 px line border),
  browser frame (14 px radius, 26 px bar, deep shadow).

### Motion rules

- One shared loop: `src/useParallaxEngine.ts` (scenes `[data-scroll-scene]`, layers `[data-scroll-layer]` with
  `data-x/y/scale/opacity/rotate/blur`, `data-phase`, `data-damping`). Helpers: `src/engine/motion.ts` (`useMotion`,
  `m.scene()`, `m.layer()`). Native scroll always; pins are `position: sticky` tracks.
- Two kinds of motion: **scrubbed** (inside pinned scenes, follows scroll 1:1, no smoothing lag) and **depth** (soft
  damping 0.16–0.2). History: damping 0.08 made scrolling "swimmy" and was rolled back (`MOTION_SYSTEM.md`); never go
  below 0.13. Structural travel ≤ 60 px.
- Text never fades from pale grey: masked line reveal, full contrast from the first visible pixel.
- Animate transform and opacity (clip-path where cheap). One owner per element's transform (`MOTION_SYSTEM.md`,
  Transform Ownership).
- Reduced motion: static, complete layout; pins removed; videos show their poster.

### File map

| Area | Files |
| --- | --- |
| Theme tokens | `config/theme.json`, `src/schema/theme.ts`, `src/engine/theme.ts` (CSS variables), `src/index.css` (874 lines, 189 font-size rules today) |
| Page layouts | `config/pages/home.json`, `projects.json`, `about.json`, `experience.json`, `contact.json`, `events.json`, `not-found.json`; chrome and overlays in `config/site.json` |
| Registry | `src/registry/componentRegistry.ts` (type → component + props schema), `src/registry/registeredTypes.ts` |
| Content schemas | `src/schema/content.ts` (projects, events, technologies, services…); dashboard forms `admin/forms/content.ts`, `admin/forms/sections.ts` |
| Chrome | `src/chrome/Navbar.tsx`, `Footer.tsx`, `Cursor.tsx`, `ScrollProgress.tsx` |
| Blocks | `src/blocks/*.tsx` (named per task below); `src/stackLayout.ts`, `src/educationMotion.ts` |
| Tests | `tests/*.test.mjs` (unit), `e2e/*.spec.ts` (public), `e2e-dashboard/`, `scripts/ux-check.mjs` (layout guard, axe, JS budget) |

### Checks

`pnpm exec tsc --noEmit` · `pnpm test` · `pnpm build` · `pnpm test:e2e` · `pnpm ux:check` (after build) · plus
`pnpm test:api` and `pnpm test:e2e:dashboard` when a content schema or the dashboard changes. Screenshots at 390 and
1440 px next to the board; a motion sheet (frames at 0, 25, 50, 75, 100 % of each scene); one reduced-motion
screenshot. Headless Chromium only, stated as such; never claim a physical-device test.

### Done when (every scene task)

Matches its board at 390 and 1440 px · follows its motion spec · no sideways overflow at 320–1440 px · full-contrast
text throughout animation · reduced motion static and complete · keyboard reachable with visible focus · anything on
hover also works on focus and tap · 0 axe violations · every existing feature and content field still works.

---

## Phase 0: fixes that do not wait

<a id="m0-1"></a>
### M0.1 Events open from home

- **Board:** [B05](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-FieldLog): the whole event card leads
  to the event page.
- **Today:** `config/pages/home.json` field log (`events_list`) has no `onEventOpen` action; `config/pages/events.json`
  has it (navigate to `/events/{$item.slug}`, overlay). `src/blocks/EventsList.tsx` renders the title as a link only
  when that action exists.
- **Build:** add the same `onEventOpen` action to the home `events_list` node.
- **Done when:** e2e clicks an event title on home and lands on its event page; Back returns to home at the same scroll.

<a id="m0-2"></a>
### M0.2 Ambient video

- **Board:** [B03](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-CaseStudy) cover and
  [B05](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-FieldLog) event cover: film plays silently, no
  browser controls, one small round pause button.
- **Today:** `src/blocks/Media.tsx` adds `controls` when asked; `CaseStudyView.tsx` (cover) and `EventDetailView.tsx`
  (cover and moments) pass `controls`.
- **Build:** a `Video` mode without browser controls: muted, loop, `playsInline`, plays only while on screen
  (IntersectionObserver), one pause/play button (≥ 44 px, `aria-label`, `aria-pressed`), poster only under reduced
  motion. Keep `controls` available for content that needs it.
- **Done when:** e2e: no `controls` attribute on covers; the button pauses and resumes by mouse and keyboard; reduced
  motion shows the poster and no playback.

<a id="m0-3"></a>
### M0.3 Tablet overflow in the stack wall

- **Board:** [B06](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Stack).
- **Today:** at 768 px the page scrolls 2 px sideways; `.stack-tile-motion` sits at −16 px (`src/blocks/StackWall.tsx`,
  `src/stackLayout.ts`, rules in `src/index.css`).
- **Build:** clip or limit the assembly travel at the grid edge so no tile leaves the grid at any width.
- **Done when:** `ux:check` and a 768 px run report 0 px sideways scroll; `tests/stack-bricks.test.mjs` passes.

<a id="m0-4"></a>
### M0.4 Cursor readable on dark surfaces

- **Board:** [B09](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Finale) (dark finale), pop-ups.
- **Today:** `src/chrome/Cursor.tsx` draws a dark dot that sits over text on dark overlays (seen on the capability
  pop-up).
- **Build:** invert the cursor on dark surfaces (e.g. `mix-blend-mode: difference` or a surface-aware class).
- **Done when:** screenshot of the capability pop-up and contact with the cursor over text, both readable.

<a id="m0-5"></a>
### M0.5 Phone glitches from the audit

- **Today:** at 390 px the project drawing's three labels overlap (`src/blocks/TechnicalVisual.tsx`,
  `ProjectList.tsx`); the capability ↗ touches the text (`ServicesList.tsx`); Education shows a stray dot and line on
  desktop (`Education.tsx`, `src/educationMotion.ts`).
- **Build:** fix each in place; later tasks replace these sections, so keep the fixes small.
- **Done when:** screenshots at 390 and 1440 px without the three issues.

## Phase 1: foundation (B00)

<a id="m1-1"></a>
### M1.1 Type scale tokens + migration

- **Board:** [B00](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Main), left column.
- **Today:** 60 type styles, ~30 sizes from 7 to 137 px, about 300 elements at 7–9 px; sizes are raw values across
  `src/index.css`.
- **Build:** the eight styles from [Design tokens](#design-tokens-from-b00-go-into-configthemejson) as tokens in
  `config/theme.json` (+ `src/schema/theme.ts`), exposed as CSS variables by `src/engine/theme.ts`; utility classes or
  mixins in `src/index.css`; replace every raw font-size; bump 7–9 px labels to the 11 px Label style; dashboard
  Design page still edits the new tokens.
- **Done when:** a type-style audit finds ≤ 14 combinations and nothing under 11 px; screenshot sheets of every page
  show no overflow from the larger small text; `pnpm ux:check` layout guard clean.

<a id="m1-2"></a>
### M1.2 Spacing scale + section rhythm

- **Board:** B00, middle column.
- **Build:** spacing tokens (8 px base), section padding 128 / 72 px, gutters 61 / 20 px; replace raw paddings and
  gaps in section-level rules.
- **Done when:** every section uses the tokens; full-page sheets at 390 and 1440 show even rhythm; the Products and
  Education empty bands from the audit are gone.

<a id="m1-3"></a>
### M1.3 Motion tokens

- **Board:** B00, "Motion tokens".
- **Build:** durations, easings and depth multipliers in `config/theme.json` → CSS variables; replace raw transition
  durations and easings.
- **Done when:** no raw durations or cubic-beziers outside the token layer (grep); reduced motion still zeroes them.

<a id="m1-4"></a>
### M1.4 Engine: multi-stop keyframes

- **Board:** B00 note "Motion vocabulary".
- **Today:** `src/useParallaxEngine.ts` samples three values (enter, middle, exit) with smoothstep (`sample()`).
- **Build:** accept N stops (`"0:40, .2:0, .6:0, 1:-60"`); the three-value form keeps working unchanged; `m.layer()`
  in `src/engine/motion.ts` accepts both.
- **Done when:** unit tests for N-stop sampling; screenshot diff of today's scenes shows no change.

<a id="m1-5"></a>
### M1.5 Engine: pinned scrubbed scenes

- **Board:** B00 note; used by B01, B02A, B03, B04, B08, B09.
- **Build:** a registered `pinned_scene` primitive (Zod props: track length in svh, phone length, `pinOnPhone`)
  rendering a sticky inner stage inside a tall track; its layers are **scrubbed** (follow scroll 1:1, no damping),
  while depth layers elsewhere keep damping. `--scene-progress` 0 → 1 across the pinned range. Pins are removed under
  reduced motion and on very short screens (< 560 px tall).
- **Done when:** unit/e2e: progress is 0 / .5 / 1 at the track's start / middle / end; a scrubbed layer settles within
  one frame; wheel, keyboard and touch scrolling stay native; the home scroll budget is reviewed (today 12 desktop
  screens) and recorded.

<a id="m1-6"></a>
### M1.6 Engine: depth on phones

- **Today:** every layer runs at 26 % strength below 600 px, 66 % below 1100 px.
- **Build:** per-layer opt-in (`data-phone="0.6"`) used by the layers the boards mark for phones; others keep today's
  attenuation.
- **Done when:** a 390 px motion sheet shows visible depth on opted-in layers only.

<a id="m1-7"></a>
### M1.7 Reveal, count-up and odometer primitives

- **Board:** B00; used on B01 (statement), B02A/B03 (numbers), B04/B08 (years), B09 (headline).
- **Build:** masked line reveal (lines rise from a clip, 700 ms, 60 ms stagger, full contrast), count-up number (once,
  when visible; keeps suffixes like "+" and "%"), odometer digits (scrubbed by scene progress). Each registered with a
  Zod schema or used inside blocks.
- **Done when:** unit tests for number parsing; reduced motion shows the final state; screen readers read the final
  text (no counting announced).

<a id="m1-8"></a>
### M1.8 Preview card

- **Board:** B00 card family, [B10](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Pages) note; used by
  B02A lists, B05, B06, B09.
- **Today:** `src/blocks/FloatingPreview.tsx` (small hover card used by the field log).
- **Build:** grow it into the shared preview card: 480 px, image or silent film, one line, key fact; follows the cursor
  with a 120 ms lag, sits right of the cursor and flips at the screen edge, never covers the row text; scales in from
  0.96 (base 360 ms). Fine pointers only; focus shows it beside the item; touch opens the item directly. Loaded on
  demand.
- **Done when:** e2e: appears on hover and on keyboard focus, hides on Escape and blur; no layout shift; JS budget held.

<a id="m1-9"></a>
### M1.9 Browser/device frame

- **Board:** B00 card family; used on B02A, B03, B05, B10.
- **Build:** a frame primitive around images and films (browser bar with three dots, 14 px radius, deep shadow); media
  depth (1.15× + scale 1.06 → 1) on the frame, not the media.
- **Done when:** used by M2.2, M3.1, M3.2; matches the boards.

<a id="m1-10"></a>
### M1.10 Load scene code on demand

- **Decision:** Q3.
- **Build:** each section's scene logic loads when the section is about to enter the viewport (dynamic import), with
  the static layout rendered first; `scripts/ux-check.mjs` keeps the 130 KB initial limit.
- **Done when:** `pnpm ux:check` passes at ≤ 130 KB; if not possible, a written proposal with numbers for the owner
  (status `owner`).

<a id="m1-11"></a>
### M1.11 Navigation

- **Board:** [B01](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Hero), top bar.
- **Motion:** translucent from the first scroll; current section name appears next to the name; 2 px progress line.
- **Today:** `src/chrome/Navbar.tsx`, `src/chrome/ScrollProgress.tsx`; items from `config/site.json`.
- **Build:** translucent bar (paper at 78 % with backdrop blur), section name from the section in view (labels from
  the existing section eyebrows), progress line under the bar; phone: name + 44 px MENU button opening the links.
- **Done when:** matches B01 at both sizes; section name updates while scrolling; menu works by keyboard.

## Phase 2: home sections, top to bottom

<a id="m2-1"></a>
### M2.1 Hero

- **Board:** [B01](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Hero).
- **Motion:** pinned 180 svh. 0–20 %: statement lines rise one by one (60 ms apart). 20–60 %: portrait separates from
  its plates (plates 0.6×, portrait 1.15×, +40 px gap), grid drifts back. 60–100 %: the hero scales to 0.92 and
  darkens slightly while Products slides up over it as a sheet with rounded top corners. Phone: same order, 120 svh,
  no pin on very short screens.
- **Today:** `src/blocks/Hero.tsx`; content `person`, `hero.scrollCue`; home order in `config/pages/home.json`.
- **Build:** hero inside a `pinned_scene`; masked statement; the Products section header becomes the rising sheet.
- **Data:** unchanged (`content.person`, portrait).
- **Done when:** [shared](#done-when-every-scene-task) + motion sheet matches the spec.

<a id="m2-2"></a>
### M2.2 Products, one scene per project

- **Board:** [B02A](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-WorkA).
- **Motion:** pinned 200 svh per project. 0–25 %: giant title slides in from the right edge; framed cover film rises
  120 px and settles 1.06 → 1. 25–60 %: outcome and stack chips reveal; the key number counts up. 60–100 %: the frame
  shrinks toward the corner, the next project's title pushes in. Index rail 01/04 fills. Phone: no pin; one full-screen
  card per project with the film on top.
- **Today:** `src/blocks/ProjectList.tsx` (rows with drawings, sticky tracks), `TechnicalVisual.tsx`; home
  `project_list` node.
- **Build:** a new registered block (e.g. `project_scenes`) used on home; the row list stays for the Projects page
  (M3.4). Film = project `media` in the frame (M1.9); without media, the project drawing in the frame.
- **Data:** `metadata.title`, `category`, `year`, `role`, `outcome`, `stack`, `result` (key number), `media`.
- **Done when:** [shared](#done-when-every-scene-task) + works with 1 project (live) and 4 (fixture); each scene opens
  the case study.

<a id="m2-3"></a>
### M2.3 Experience

- **Board:** [B04](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Experience).
- **Motion:** pinned 60 svh per role. Year rolls like an odometer (digits slide 100 %). Role cards slide in from the
  right with depth (card 1×, metric chips 1.15×). Progress list fills per role. Clicking a card opens the story
  overlay. Phone: no pin; stacked cards, the year sticks at the top of each.
- **Today:** `src/blocks/ExperienceTimeline.tsx` (scroll-stepped sticky timeline, no depth layers),
  `ExperienceStory.tsx`.
- **Build:** rebuild inside a `pinned_scene`; metrics as stat chips; keep the existing story overlay action.
- **Data:** `content.experience` (company, role, period, stack, summary, metrics).
- **Done when:** [shared](#done-when-every-scene-task) + "Read the full story" still opens the overlay.

<a id="m2-4"></a>
### M2.4 Field log

- **Board:** [B05](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-FieldLog), top half.
- **Motion:** whole card is a link; hover/focus: photo scales 1.04, moments slide up over it; list enters with an 80 ms
  stagger. Phone: full-width cards, first moment under the photo.
- **Today:** `src/blocks/EventsList.tsx` (rows + `FloatingPreview`).
- **Build:** card layout (photo left, text right; one event = full-width feature); preview of moments inside the card.
- **Data:** `content.events` (title, kind, start, location, project, role, organizer, media, moments, links, outcome).
- **Done when:** [shared](#done-when-every-scene-task) + a sparse event (no photo, no moments) still looks complete.

<a id="m2-5"></a>
### M2.5 Engineering stack

- **Board:** [B06](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Stack).
- **Motion:** tiles assemble by category band; bands at three depths (0.8×, 1×, 1.2×). Filter chips: tiles outside the
  category drop to 30 % and step back 20 px. Hover/tap a tile: the "used in" card lights up its projects. Phone: two
  columns, chips scroll sideways.
- **Today:** `src/blocks/StackWall.tsx`, `src/stackLayout.ts`, `tests/stack-bricks.test.mjs`.
- **Build:** bands + filter chips + "used in" card (preview-card style, M1.8).
- **Data:** `content.technologies` (label, items, usedIn) as today. No per-usage note (frontend-only scope): the card
  shows each project's title and category.
- **Done when:** [shared](#done-when-every-scene-task).

<a id="m2-6"></a>
### M2.6 How I engineer

- **Board:** [B07A](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-EngineerA) (press Play to try it).
- **Motion:** pick a discipline on the left (inside a 140 svh pin the selection also advances with scroll); the
  evidence panel cross-fades (220 ms); evidence cards rise 24 px. Phone: disciplines as a horizontal chip row.
- **Today:** `src/blocks/EngineeringMatrix.tsx` (disciplines × projects matrix of squares).
- **Build:** replace the matrix layout with list + evidence panel; evidence card = project poster, claim, evidence
  level, link to the case study; empty disciplines say "written evidence to come".
- **Data:** unchanged: `content.disciplines`, project `disciplines` and `highlights` (evidence level, discipline).
- **Done when:** [shared](#done-when-every-scene-task) + correct with 1 project and with 4 (fixture); buttons expose
  `aria-pressed`.

<a id="m2-7"></a>
### M2.7 Principles + education

- **Board:** [B08](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-About).
- **Motion:** Principles pinned 240 svh: the four tabs advance with scroll (click still works), the statement swaps by
  masked line reveal, facets slide in as small cards. Education pinned 120 svh: years roll 2020 → 2025 like an
  odometer; chapter cards cross with depth (0.8× / 1.2×). Phone: no pins; tabs as a chip row, chapters stacked.
- **Today:** `src/blocks/Principles.tsx` (selector), `Education.tsx`, `src/educationMotion.ts`.
- **Build:** both inside `pinned_scene`s; keep the tab ARIA behaviour.
- **Data:** `content.engineeringPrinciples`, `content.education` unchanged.
- **Done when:** [shared](#done-when-every-scene-task) + tab keyboard behaviour unchanged.

<a id="m2-8"></a>
### M2.8 Capabilities

- **Board:** [B09](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Finale), top.
- **Motion:** rows reveal with masked lines (no pale start). Hover/focus/tap opens a row (grid-rows 0 → auto, 360 ms)
  with one line, related work and "Discuss a project"; the arrow turns ↘ → ↗. Click still opens the capability pop-up.
- **Today:** `src/blocks/ServicesList.tsx`, `ServiceDetail.tsx`.
- **Data:** `content.services` (title, description, story) as today; no related-projects field (frontend-only scope),
  the open row shows the description and "Discuss a project".
- **Done when:** [shared](#done-when-every-scene-task) + keyboard opens rows.

<a id="m2-9"></a>
### M2.9 Contact finale

- **Board:** [B09](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Finale), bottom.
- **Motion:** background darkens as you enter (scrubbed); headline reveals word by word and scales from 0.96; grid
  drifts at 0.6×; email and booking buttons are magnetic (≤ 8 px, fine pointer only). Phone: no magnetism.
- **Today:** `src/blocks/Contact.tsx`; `content.contact`.
- **Done when:** [shared](#done-when-every-scene-task).

## Phase 3: detail pages and subpages

<a id="m3-1"></a>
### M3.1 Case study

- **Board:** [B03](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-CaseStudy).
- **Motion:** cover film rises with media depth; title lines reveal; stats count up. Contents rail sticky, current
  chapter fills. Architecture pinned 220 svh: layer planes start stacked and separate as you scroll (60 px further
  each), the active plane's chapter fades in beside it. Decisions expand on click (360 ms). End: next project's title
  grows from the bottom. Phone: planes become a vertical list with a sticky plane name.
- **Today:** `src/blocks/CaseStudyView.tsx` (346 lines: cover, results, contents, problem, 3D stack + chapters,
  decisions, learnings), `ExplodedStack.tsx`, `CaseStudy.tsx`; overlay route in `config/site.json`.
- **Data:** project metadata and `caseStudyContent` (unchanged); stats from `result`, Site content → Results and
  highlights.
- **Done when:** [shared](#done-when-every-scene-task) + existing case-study e2e pass.

<a id="m3-2"></a>
### M3.2 Event page

- **Board:** [B05](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-FieldLog), bottom half.
- **Motion:** cover with media depth; moments timeline whose line draws as you scroll; outcome counts up if numeric.
- **Today:** `src/blocks/EventDetailView.tsx`, `EventDetail.tsx`.
- **Build:** cover + facts row, challenge / built columns, moments timeline, links; empty fields left out.
- **Done when:** [shared](#done-when-every-scene-task) + the live (sparse) event looks complete.

<a id="m3-3"></a>
### M3.3 Pop-ups

- **Board:** none of their own; follow [B00](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Main).
- **Today:** `src/blocks/ExperienceStory.tsx`, `ServiceDetail.tsx`, `src/primitives/DetailOverlay.tsx`.
- **Build:** type scale, masked reveals, stat chips, frames where media exists.
- **Done when:** screenshots shown to the owner before closing the task.

<a id="m3-4"></a>
### M3.4 Projects and Events pages, other subpages

- **Board:** [B10](https://claude.ai/artifact/CRFhZD95yxTrr7QE4mUiyQ#artboard-Pages).
- **Build:** Projects page: one project = full-width feature card (dark, film right, count-up result, "Open case
  study"); several = rows with the preview card (M1.8). Events page: one event = feature card; several = the field-log
  cards. About, Experience and Contact pages reuse the home scenes.
- **Today:** `config/pages/projects.json`, `events.json`, `about.json`, `experience.json`, `contact.json`;
  `src/primitives/PageHeader.tsx`, `PageLinks.tsx`.
- **Done when:** [shared](#done-when-every-scene-task) + fixtures with 1 and 4 projects, 1 and 3 events.

<a id="m3-5"></a>
### M3.5 Page transitions

- **Board:** B10 note.
- **Motion:** the title carries over from list to detail (shared-element morph, 450 ms); none under reduced motion.
- **Today:** `src/engine/sharedTitle.ts` (remembers the clicked title), router in `src/engine/router.ts`.
- **Done when:** e2e: navigation, Back and Escape still work; reduced motion has no morph.

## Phase 4: polish and handover

<a id="m4-1"></a>
### M4.1 Reduced-motion pass

Every page with `prefers-reduced-motion: reduce`: static, complete, no pins, posters instead of films. **Done when:**
a sheet of every page.

<a id="m4-2"></a>
### M4.2 Phone pass

320 and 390 px, touch: every hover has a tap or focus equivalent; no pins on short screens; no overflow. **Done
when:** sheets at 320 and 390 px.

<a id="m4-3"></a>
### M4.3 Performance pass

Frame timing while scrolling (target 60 fps), LCP < 2.5 s, CLS < 0.1, INP < 200 ms, JS within the Q3 budget.
**Done when:** numbers in the log.

<a id="m4-4"></a>
### M4.4 Accessibility pass

axe 0, contrast during animation, keyboard paths through every scene, pause controls, focus order. **Done when:**
`pnpm ux:check` plus a logged keyboard pass.

<a id="m4-5"></a>
### M4.5 Handover

Before/after sheets of every page; the list of [placeholders] to fill in the dashboard; what to try on a real phone.
**Done when:** the owner has the summary.

---

## Content the owner fills in the dashboard (not code)

SynthGraph outcome (currently test text) and headline result; Hack-Nation event notes, moments and photos (its cover
is a SynthGraph screenshot); SynthGraph cover-video alt text; optional notes per stack usage (M2.5) and related
projects per capability (M2.8).

## Log

- 2026-12-06: audit (`docs/makeover/AUDIT.md`) and canvas B00–B10 done.
- 2026-12-06: owner approved the canvas; Q1 = A, Q2 = A, Q3 = load on demand (Claude's choice, owner can switch).
  List restructured: index + self-contained task sections.
- 2026-12-06: owner: run the loop through every task, frontend only (no dashboard, API or content schema). M2.5/M2.8 lose their optional new fields.
- 2026-12-06: M0.1 home events_list gets onEventOpen; e2e added (event-page 8 pass).
- 2026-12-06: M0.2 done: covers are ambient loops with one 44 px pause/play button (aria-pressed), sticky pause, none under reduced motion; JS 129.9 KB.
- 2026-12-06: M0.3 done: .stack-field clips its assembling tiles (overflow: clip); ux:check now also checks 768 px, 0 px sideways at all widths.
- 2026-12-06: M0.4 done: the cursor dot is light with difference blending, so it reads dark on paper and light on dark pop-ups and the contact finale.
- 2026-12-06: M0.5 done: phone project drawings hide their 7-8 px labels; capability arrow gets a 12 px gap; education marker sits in the middle column. Note: e2e/event-page.spec.ts:8 (mobile) flakes once under full-suite load (focus timing); passes 6/6 alone.
- 2026-12-06: note for M4.5: a build keeps the dashboard's published copy of `site.json` and of any page the owner
  customised (`scripts/build-content.ts` `presentationFor`); theme tokens are merged. New layout from this makeover
  shows live only for pages that are not customised. New block props stay optional so an older published copy still
  renders (M0.2 `videoPause` falls back to browser controls).
- 2026-12-06: M1.1 done: nine sizes (display, display-phone, title, heading, subhead, lead, body, small, action, label) with one tracking and weight each; type audit 14 combinations, none under 11 px; ux:check clean.
- 2026-12-06: M1.2 done: section padding 128/72 px and gutters 61/20 px via --section-y/--page-gutter; section-level gaps snapped to the 8 px scale; last project track and the education track shortened (empty bands).
- 2026-12-06: M1.3 done: durations stagger/micro/quick/base/reveal and eases out/in-out; stagger sequences are multiples of 60 ms; no raw durations or curves outside the token layer.
- 2026-12-06: M1.4 done: src/engine/keyframes.ts parses N progress:value stops; the three-value form samples identically (tests/keyframes.test.mjs compares with the old sampler); home pixel diff equal to run-to-run noise; LayerSpec gains blur.
- 2026-12-06: M1.5 done: pinned_scene primitive (length/phoneLength svh, pinOnPhone); engine 'pinned' origin runs --scene-progress 0→1 while the stage is held, layers scrubbed (no damping, full strength); pin removed under reduced motion, <560 px tall, phone opt-out. e2e/pinned-scene.spec.ts. Home scroll budget recorded: 15.7 screens desktop, 15.2 phone (ux:check). Note: registeredTypes.ts gained pinned_scene, so the API needs the same release to accept it in published pages. JS at 130.0 KB; M1.10 next.
- 2026-12-06: M1.6 done: data-phone on layers keeps that share of travel below 1100 px; opted in: hero grid and portrait, project drawing, contact grid (0.6). e2e/phone-depth.spec.ts.
- 2026-12-06: M1.10 done: scene engine (src/engine/sceneEngine.ts) and eight below-the-fold block views (src/registry/lazy.tsx) load on demand, schemas stay eager; initial JS 130.0 → 124.5 KB; first visits to /#section re-land after views render (also fixes /#contact, broken before); ux:check scans after views settle. e2e/deep-link.spec.ts.
- 2026-12-06: M1.7 done: masked reveal (rise by own height under a matching clip, 700 ms, 60 ms stagger, full contrast); section-header and contact text layers lose their opacity fades (axe found them at 30-40 % once the scan waited for settle); CountUp (results, case-study headline numbers; screen readers read the final text) and Odometer (CSS columns on --scene-progress) in src/primitives/CountUp.tsx; parser tests/countable.test.mjs; e2e/count-up.spec.ts.
- 2026-12-06: M1.8 done: FloatingPreview grown into the shared card: 480 px (token preview-card), 16:9 media, one line + key fact (PreviewBody); right of the pointer, flips at the edge, anchored below/above the row so it never covers it; 120 ms lag; scale-in from .96; Escape and blur hide it; touch opens the row. Event moments moved out of the card (too tall); still on the event page. e2e/preview.spec.ts.
- 2026-12-06: M1.9 done: src/primitives/Frame.tsx (bar with three dots, 14 px radius token frame, 26 px bar token frame-bar, approved preview shadow since the theme schema allows only that shadow); depth on the frame (1.15x travel, scale 1.06 -> 1, phone 0.6). tests/frame.test.mjs. Used from M2.2, M3.1, M3.2.
- 2026-12-06: M1.11 done: translucent once scrolled; the section in view (its own eyebrow on the page) next to the wordmark; progress line under the bar; phone: 44 px MENU button (menuLabel in site.json, optional) opening the links plus contact, keyboard and Escape. e2e/navigation.spec.ts.
- 2026-12-06: M2.1 done: hero is a pinned scrubbed scene (180 svh; pinned-track markup); lines rise in turn on arrival; 20-60 % portrait separates from plates (0.6x / 1.15x, 40 px apart), grid drifts back; 60-100 % stage scales to .92 and darkens as the Products section rises as a rounded sheet (home only, .hero + .projects). Phone: no pin (taller than one screen), deviation from the board's 120 svh. Layout guard ignores a pinned stage's text where a later section covers it. Motion sheet m21 checked.
- 2026-12-06: M2.2 done: new project_scenes block on home (project_list stays on /projects): pinned 200 svh per project; title slides in from the right, framed cover rises 120 px and settles 1.06 -> 1, copy unmasked by --scene-progress (25-45 %), key number counts up, frame shrinks toward the corner; rail fills; phone: stacked card per project with the film or drawing on top. Checked with the 4-project fixture and the 3-project repository build; one project is the same markup once. Route e2e uses scene titles.
- 2026-12-06: M2.3 done: experience_timeline view rebuilt as a pinned scene (100 + 60 svh per role): odometer year (rolls by transition, scrub=false), progress list fills per role, role card slides in from the right with stat chips at 1.15x, the next role waits behind; phones and reduced motion: every role as a card with a sticky year. Read full story still opens the overlay (overlays.spec). Odometer gained scrub and a correct default start.
- 2026-12-06: M2.4 done: events as cards (whole card opens the event via a stretched title link; inner links above it); photo left, moments slide up over it on hover/focus; cards enter one after another; single event = full feature; sparse event = text card; phone: full width, first moment under the photo. Floating preview moved to the Projects page rows (B10), tests retargeted. JS 126.8 KB.
- 2026-12-06: M2.5 done: filter chips (allLabel, optional) with 30 % + step-back for other categories; category bands at 0.8/1/1.2 depth via data-strength; used-in card beside the wall (hover, focus, tap) naming projects with title + category and linking them (onProjectOpen, optional projects prop); phone: chips scroll sideways, card under the wall. ProjectList view now loads on demand (JS 123.8 KB). e2e/stack.spec.ts.
- 2026-12-06: M2.6 done: matrix replaced by a discipline list (aria-pressed, evidence counts) + evidence panel (cards: poster, claim, evidence level, case-study link; tagged-only = evidence to come); pinned 140 svh, scroll advances the discipline only while pinned; panel cross-fades 220 ms, cards rise 24 px; phone: chip row. e2e/engineering.spec.ts rewritten.
- 2026-12-06: M2.7 done: principles pinned 240 svh, tabs advance with scroll only while pinned (tablist ARIA and keys unchanged), statement swaps with a masked rise, facets slide in as cards, phone chips; education pinned 120 svh, the second chapter's start year rolls up from the first's (scrubbed odometer), chapters at 0.8x/1.2x depth, marker runs the rule; phones/short/reduced: no pins.
- 2026-12-06: M2.8 done: capability rows (button + disclosure): titles masked; hover/keyboard focus opens the row (grid rows 0fr->1fr, 360 ms) with the description and Discuss a project (discussLabel + email, optional; tracked), arrow turns; closed panels are visibility:hidden; click/Enter still opens the pop-up. Home and contact. e2e/capabilities.spec.ts.
- 2026-12-06: M2.9 done: the finale's background mixes from gray to dark with the scene's progress (never light, so text keeps contrast); the headline rises word by word (60 ms) and settles from 0.96; grid at 0.6x (data-strength); email and booking are magnetic, capped at 8 px, fine pointer only (engine targets .contact-action.magnetic). Phase 2 complete.
- 2026-12-06: M3.1 done: cover film in a dark Frame with depth; title rises on arrival (not during the shared-title flight); count-up stats, sticky contents rail and separating planes kept; decisions open why/alternatives from a toggle (360 ms); next project's title grows in; phone: sticky tier names. Note: one 68 ms long task on home desktop in one ux:check run, not reproduced in two reruns; watch in M4.3.
- 2026-12-06: M3.2 done: cover film in a Frame with depth, rising title, facts row (role, organiser), moments timeline whose line draws with the stage's progress, outcome through CountUp (counts when numeric), growing next title; sparse event (no media, moments, outcome) checked complete.
- 2026-12-06: M3.3 done: experience story and capability pop-ups: title rises from a mask, parts follow at full contrast, stat chips (shared statOf in src/blocks/statChips.ts), technology chips; phone titles fit (min(display-phone, 11.5vw)). Screenshot sheet sent to the owner for review (popups-M3.3.png); changes they ask for go in M4.
- 2026-12-06: M3.4 done: Projects page shows a dark full-width feature card for one project (film right, count-up result, case-study button), rows with the preview card for several; Events page one = feature card, several = field-log cards (M2.4); About/Experience/Contact reuse the home scenes. Unit test for 1/4 projects and 1/3 events; single-project screenshot checked by temporarily hiding fixture projects. deep-link e2e now polls the settled position (one load-related failure in a full run).
- 2026-12-06: M3.5 done: the title carries from list row, field-log card or home scene into the detail header in 450 ms (new duration token morph); none under reduced motion or touch (existing test); e2e: morph from a home scene, Back, Forward and Escape. Phase 3 complete.
- 2026-12-06: M4.1 done: reduced-motion sheets of every page at 1440 and 390 (UX_SHEETS_REDUCED=1 pnpm ux:sheets reduced, test-results/sheets/reduced): static, complete, no pins, posters. Found and fixed: the hero shade turned black (reduced motion forces scroll layers to opacity 1), now hidden. /events shows Not found in the repository build because it has no visible events (visibleWhen, existing behaviour).
- 2026-12-06: M4.2 done: 320 and 390 px with touch on every page: no sideways scroll (scrollWidth check per page), screens checked (phone-320/390 sheets in the scratchpad), no sticky pinned stage on a 740x390 screen. Hover equivalents: preview card fine-pointer only (rows open on tap), stack tiles tap to fill the used-in card, capability rows tap to the pop-up, event cards show the first moment, cursor hidden on touch.
- 2026-12-06: M4.3 done (production build, headless Chromium, no GPU; tab-scrolled with 40 wheel steps, one click): LCP 152-492 ms; CLS 0-0.035 (was 0.17-0.35 on /projects and /about: on-demand views now hold 100svh while loading); INP 0-128 ms; frame time median 16.7 ms on every page, p95 16.7-33.3 ms, home desktop 12 of 256 frames over 33 ms; initial JS 124.3 KB of 130. Also fixed: wheel damping scrolled the page behind an open overlay when the pointer was over the overlay bar.
- 2026-12-06: M4.4 done: ux:check axe 0 on every page at 1440 and 390; keyboard pass (Tab through /, /projects, /about, /events, a case study and an event page at both sizes): every stop comes into view and sits in front, focus styles present (event cards ring the whole card, planes come forward); fixed: the principle panel hid its keyboard focus ring. Contrast during motion: text never fades (masked reveals), contact background mixes from gray-85 (light text 7:1). Pause control on every ambient film; no infinite animation under reduced motion.
- 2026-12-06: M4.5 handover written (docs/makeover/HANDOVER.md) and before/after sheet published; all makeover tasks done.
