# Redesign spec

What to build, measured from the approved prototypes. The prototypes are the reference for look, motion and phone
behaviour; this file gives the numbers and rules so nothing has to be guessed from their source. Prototype code is
throwaway: rebuild everything as registered blocks with Zod props, design tokens and the shared motion engine
(`AGENTS.md` rules). Where a value below has no token yet, add a token to `config/theme.json`; never hard-code it in a
component.

| Prototype | Used for | Status |
| --- | --- | --- |
| `portfolio-concepts.html` | Phase B: first screen B, projects A, evidence B + C | Owner chose B / A / B + C |
| `project-concepts.html` | The 10 standard parts (tab "Standard parts"); directions A, B, C | Superseded by the combined direction, except the standard parts |
| `combined-concepts.html` | Phase E: project and event pages | **Approved direction** |
| `portfolio-ux-audit.html` / `AUDIT_FINDINGS.md` | Findings H1–L3 and the copy table | Input |

Open a prototype by loading the HTML file in a browser. Each has Desktop / Phone 390 / Reduce motion toggles.

**Content honesty.** The prototypes use real content from `portfolio.json` except where they say "sample" or
"stand-in": the event moments, the two sample events, the stand-in clips and photos, the drafted principles and the
stack depth tiers. Never ship sample content. Where the real content is missing, the part is left out.

---

## 1. Phase B: home page

### 1.1 First screen: "Index hero" (B.2), prototype `portfolio-concepts.html` → First screen → B

- Two columns on desktop (≈ 1.2 : 1), stacked on phones.
- Left: small label (name · role · city), statement as the largest type on the page, one line of facts (key stack,
  roles since, degree, availability), two actions: *See all projects* (primary) and *Download CV* (only when a CV is
  uploaded; never a dead link).
- Right: small portrait (≈ 140 px wide), label "Selected work", then one row per featured project: name, one-line
  outcome (new `outcome` field, B.1), and the headline result with its label (new `result` field, B.1), e.g.
  "230+ / automated tests in CI". Rows link to the case study.
- Must hold at 1440×900 and 390×844: name, role, availability, one action and the first project with its result are
  visible without scrolling.

### 1.2 Projects: "Outcome rows" (B.3), prototype → Projects → A

- One row per project: name (existing large uppercase style), category · year, outcome sentence, role, 3–4 stack chips,
  and on the right the headline result (large) with its label and "Case study". Nothing appears only on hover.
- No sticky stacking of rows. Three projects take ≤ 1.5 screens on desktop.
- An incomplete project (no summary) is not listed (A.4).
- Phase E replaces the hover behaviour with the floating preview (§2.2); B.3 only makes the rows complete.

### 1.3 Results: "Numbers first" (B.5), prototype → Evidence → B

- Right after the hero. Grid of results, 3 columns on desktop, 2 on phones, hairline gaps.
- Each tile: value (very large), label, source (project or role) as a link to that case study or role.
- Values come only from the `results` list (B.4); no number is computed or invented.

### 1.4 Stack by depth (B.6), prototype → Evidence → C

- Replaces the 33-tile wall. Three tiers (daily · shipped with · familiar), each a heading and a grid of tools.
- Each tool shows where it was used inline ("SynthGraph, Eber"); no hover needed.
- The tier comes from a new `depth` field per tool; the owner sets it (O.4). Until set, tools appear in "shipped with".

### 1.5 Evidence matrix (B.7)

- Moves from home to `/about`. Disciplines without evidence collapse into one line ("Also worked on: …") instead of
  repeated "evidence to come".

---

## 2. Phase E: project and event pages (combined direction)

Reference: `combined-concepts.html`, tabs Projects and Events. The standard parts are in `project-concepts.html`, tab
"Standard parts".

### 2.1 Standard parts of a case study (in this order)

1. Preview (list row + floating preview) · required
2. Cover: label (category · year), title, one-line outcome, role, stack, links (live, source, docs), demo media · required
3. Results: 1–3 measured numbers
4. Brief: problem, context, my role, constraints
5. Architecture: tiers (presentation, application, data, delivery …) as the exploded stack + layer chapters
6. Decisions: decision, why, alternative considered and its trade-off
7. Principles: statement, where applied (must cite evidence in this project)
8. Learnings
9. Next project

A part with no content is omitted, including its index entry. ParkRabbit and Eber in the prototype show the shorter
result.

Events use: cover (kind · date · place, title, what was built, role, outcome, links, lead media), Overview (the
challenge), Moments (stack of photos/clips + moment chapters), Outcome, Related project, Next event.

### 2.2 Floating preview on list rows (E.2)

| Property | Value |
| --- | --- |
| Trigger | pointer enters a row (desktop, fine pointer); keyboard focus on the row link |
| Content | media (video muted + looping, else image), one-line outcome, headline result (projects) or what was built + outcome (events) |
| Size | width min(360 px, 60% of container); border 1 px ink; shadow `0 24px 48px -24px rgba(ink, .45)` (token) |
| Position | pointer + (24, 24) px, clamped 8 px inside the section; follows with easing: each frame `current += (target − current) × 0.16` until within 0.5 px |
| Enter/leave | opacity 0→1 and scale 0.9→1, duration `mid` (380 ms), ease `cubic-bezier(.16,1,.3,1)`; first appearance jumps to position (no glide from the corner) |
| Keyboard | card placed beside the focused row (right edge, top aligned); hidden on blur |
| Touch / coarse pointer | first tap opens a bottom sheet (slides up, `slow` 650 ms) with media, title, *Open* and *Close*; *Open* opens the page; tapping another row replaces the sheet |
| Reduced motion | card appears without scale or easing; video shows its poster, does not play |
| Accessibility | the card is `aria-hidden` (decorative duplicate); everything in it is also on the page; the row link has a full accessible name |

### 2.3 Opening a page (E.3)

- The row title moves into the page header (shared element): measure both rects, animate a fixed-position copy with
  `translate` + `scale(fontSize ratio)`, duration `slow` (650 ms), same ease; the real header title is hidden until
  the copy lands. The page fades in (`mid`). The list behind scales to 0.96 and dims (brightness .88).
- Use the View Transitions API where available, otherwise the manual version; reduced motion and phones: plain fade.
- Focus moves to the page (close button or heading); Escape and Close return focus to the row; URL stays
  `/projects/<slug>` (existing overlay routing) and `/events/<slug>` for events.

### 2.4 Contents index (E.4)

- Desktop: left column 190 px, sticky (top = below the page bar), label "Contents", list with a 1 px rule on the
  left; the active entry is ink, others muted; a 2 px ink marker slides to the active entry (`mid`).
- Entries: one per present part; Architecture lists its layers as indented sub-entries (Events: Moments lists its
  moments).
- Active entry: the last part or chapter whose top is above 40% of the viewport height.
- Click: smooth scroll (instant with reduced motion) to the part, offset by the sticky bar height.
- Phones (container < 720 px): becomes a horizontal chip bar sticky under the page bar; sub-entries hidden; the active
  chip is underlined and scrolled into view horizontally (scroll the bar itself; never `scrollIntoView`, which would
  also scroll the page).

### 2.5 Exploded stack with chapters (E.5)

One block, used for project layers and event moments.

| Property | Value |
| --- | --- |
| Layout | two columns (stack 1fr, chapters 1fr) inside the content column; stack column sticky (top ≈ 76 px); phones: one column, stack not sticky |
| Stack | perspective 1400 px; planes container `rotateX(58deg) rotateZ(-38deg)`, 320×200 px (phones 220×138); each plane `translateZ(i × gap)`, bottom tier first |
| Gap | from 22 px to 86 px (phones 62 px) as the stage moves from 80% to 20% of the viewport; photo stacks 34 → 130 px |
| Fly-in | once, when 25% of the stack is visible: planes start at `translateZ(i × gap + 260px)`, opacity 0, staggered 90 ms per plane, `slow` |
| Plane content | layers: tier name (small caps label) + component chips; infra tier dashed. Moments: photo/poster filling the plane + time label |
| Active plane | the plane whose chapter is in view (last chapter top above 45% of the viewport, only while the stage is in view); lifts +22 px; layers: ink background, paper text; photos: 2 px ink outline, other photos at 55% opacity |
| Chapters | one per layer (projects) or moment (events), grouped under the tier name; min-height 380 px on desktop so each can become active; non-active chapters at 45% opacity on desktop only (text must stay ≥ 4.5 : 1 when active; dimming applies only while another chapter is active) |
| Click a plane | marks it active and scrolls its first chapter to the top (smooth; instant with reduced motion) |
| Keyboard | planes are buttons with a full label ("Application layer: NestJS API"); a visible list of tier buttons under the stack duplicates them in reading order |
| Tier without a chapter | shows a short chapter with the tier's components (no "coming soon") |
| Reduced motion | no 3D: planes become a flat vertical list (top tier first), no fly-in, no gap change, no chapter dimming |
| Performance | transforms and opacity only; one rAF-throttled scroll handler through the shared scene engine; no long tasks while scrolling |

### 2.6 Media (Phase D, used by E)

- Video in previews and moments: muted, looping, `playsinline`, poster first, starts only when visible, pauses when
  hidden; never autoplay with reduced motion or `Save-Data`; no download button or context menu.
- Images: responsive sizes, lazy below the fold, required alt text.

---

## 3. Motion tokens to add or reuse

| Token | Value in the prototypes |
| --- | --- |
| duration fast / mid / slow | 200 / 380 / 650 ms |
| ease (emphasised out) | cubic-bezier(.16, 1, .3, 1) |
| preview follow factor | 0.16 per frame |
| stack stagger | 90 ms |

Check `config/theme.json` first; reuse existing motion tokens where they are close, and record any change in
`MOTION_SYSTEM.md`.
