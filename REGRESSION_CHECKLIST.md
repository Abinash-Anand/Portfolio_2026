# Regression Checklist

> **Historical reference (2026-12-03).** This document describes the pre-schema implementation. Since the
> schema-driven rebuild (`SCHEMA_DRIVEN_ARCHITECTURE.md`) it no longer constrains structure; use it to understand how
> existing visuals and motion behave. Binding rules are in `AGENTS.md` and `STABILITY_CONTRACT.md`.

Use this manual checklist after meaningful changes, alongside `STABLE_BASELINE.md`, `STABILITY_CONTRACT.md`, and `MOTION_SYSTEM.md`. Compare with the protected implementation rather than assuming every desired behavior already exists. This document records no completed tests.

Record before testing:

- Change / commit: __________
- Tester / date: __________
- Browser / version / OS: __________
- Device / viewport width × height / zoom: __________
- Input: physical trackpad / physical mouse wheel / touch / keyboard / simulation (specify): __________
- Motion preference: normal / reduced: __________
- Approved behavior differences and affected systems: __________

Check a box only after verification. Record failures, known baseline limitations, not-applicable checks with reasons, and unperformed checks separately; do not treat an unavailable test as passed. Repeat relevant checks across the input, viewport, and preference combinations below. Baseline limitations are not permission to introduce new regressions or silently fix unrelated behavior.

## Navigation

- [ ] Persistent navigation remains at the top while scrolling (implemented with `position: fixed`, not CSS sticky).
- [ ] Scrolling beyond 24 px applies the existing header background/blur/border treatment.
- [ ] Work navigates to `#work` correctly on layouts where the link is displayed.
- [ ] About navigates to `#about` correctly.
- [ ] Experience navigates to `#experience` correctly.
- [ ] Contact navigates to the dark `#contact` section; it does not open a modal.
- [ ] Active-link indication updates where a matching primary link exists; note the baseline's initial Work state and sections without matching links.
- [ ] Wordmark and footer Back to top return to `#top`.
- [ ] Keyboard activation and focus outlines remain usable; hash navigation preserves native scrolling.
- [ ] At ≤800 px, wordmark and Contact remain reachable while primary links are intentionally hidden; do not expect a hamburger menu.

## Hero

Hero (2026-10-04) is a two-zone portrait composition, not the former node-visual layout — see `ARCHITECTURE.md`'s
"Hero: portrait composition" and `MOTION_SYSTEM.md`'s matching entry for the full mechanism.

- [ ] Headline renders all three lines with the exact line breaks ("OWNING AND SHIPPING" / "SCALABLE, RELIABLE WEB"
      / "PRODUCTS END TO END." for the real content) without clipping or unexpected wrapping at any desktop width.
- [ ] Inter actually renders at weights 400/500/600 after font loading, including when Google Fonts hosts are blocked; no external font dependency or missing local font request remains.
- [ ] Eyebrow (role), headline, summary, portrait, backing plates, and metadata stack all render and retain their
      hierarchy — the portrait never competes with or overlaps the headline.
- [ ] The portrait photograph renders uncropped-looking and undistorted (natural aspect ratio preserved via
      `object-fit:cover`, no stretching); its two backing plates are visible (subtle gray fill, visible border),
      offset top-left and bottom-left of the portrait, never the dominant visual element.
- [ ] The right-side metadata stack (location, connector + dot, name, rule, role) is fully legible and never
      overlaps the portrait photograph itself.
- [ ] Desktop hero track/sticky interior and the projects' emergence preserve the baseline composition.
- [ ] Copy block, portrait image, and the two backing plates retain distinct, independent scroll responses (the
      plates visibly separate from the portrait as the section scrolls); no unintended corrections or jitter appear.
- [ ] Fine-pointer parallax on the portrait image works under normal motion.
- [ ] Scroll cue remains visible/usable as appropriate to scene progress and navigates to Work.
- [ ] At ≤800 px: content stacks naturally in reading order (eyebrow → headline → summary → portrait → metadata →
      scroll cue), the portrait and backing plates scale down without becoming illegibly small, and the section is
      no longer pinned/clipped (it flows to its natural height) — confirm no content is cut off at any mobile
      viewport height.
- [ ] Reduced motion: the resting composition is visually identical to normal motion's resting state; no transform
      or opacity animation plays, and the section is unpinned exactly as at ≤800 px.
- [ ] `hero.visual`/`TechnicalVisual`'s node rendering is confirmed unaffected elsewhere (Projects' own art layers
      and `ProjectDetail`'s art still render correctly) even though Hero no longer displays it.

## Projects

For each project, perform every check below on a normal-motion pointer desktop, then repeat relevant opening/content/closing checks on narrow/touch and reduced-motion layouts. “Image visual” means the existing CSS technical art, not a photographic asset. On mobile, descriptions/CTAs are always visible; hover is not required.

### Project routes (all projects)

`pnpm test:e2e` automates the simulated-input parts of this list (see `playwright.config.ts`); run it, then confirm by hand what it cannot: physical pointer/touch feel and the absence of a native pointer over the custom cursor.

- [ ] Each row is a real link to `/projects/<slug>`: hovering shows the URL in the status bar; cmd/ctrl-click, shift-click and middle-click open it in a new tab/window and leave this page untouched; a plain click opens the overlay in place without a page load.
- [ ] Opening pushes `/projects/<slug>` and sets the tab title to the project; Close, Escape and browser Back each close it, return the URL to the index, restore the tab title and focus the row; page scroll position is unchanged. Forward reopens it. Pressing Escape twice quickly never navigates away from the site.
- [ ] Loading `/projects/<slug>` directly (and refreshing it) opens that project over the index; closing replaces the URL with the index and lands on that project's row, focused.
- [ ] An unknown `/projects/<anything>` loads the index with no overlay and the URL rewritten to the index.
- [ ] After a project closes, `#` navigation links, the hero scroll cue and Back to top still work.
- [ ] Experience and Services details still open and close as before and never change the URL.
- [ ] After a production build, `dist/projects/<slug>/index.html` exists for each visible project with that project's title/description/OpenGraph tags, `dist/og/` holds a 1200×630 card per page, and `dist/index.html` carries the person's title rather than the template's. On the deployed site, a project URL pasted into a link-preview validator shows its own title, description and card.
- [ ] The tab title follows the open project and returns to `<name> · <role>` on close, including after a direct load.
- [ ] The row has no native pointer cursor on desktop (the custom cursor and its label remain); Enter activates it from the keyboard (links do not activate on Space).

### Code Sentinel

- [ ] Row renders in the correct order with matching title, metadata, and copy.
- [ ] Hover background/title/description/CTA/metadata behavior works.
- [ ] Node technical visual and its internal depth render correctly.
- [ ] Art hover scale works and composes with scroll/pointer movement.
- [ ] Click or keyboard activation opens the Code Sentinel detail.
- [ ] Detail content, architecture nodes, and chapter progression match the selected record.
- [ ] Close and Escape dismiss the modal correctly without losing page position.

### Facility Importer

- [ ] Row renders in the correct order with matching title, metadata, and copy.
- [ ] Hover background/title/description/CTA/metadata behavior works.
- [ ] Pipeline technical visual and its internal depth render correctly.
- [ ] Art hover scale works and composes with scroll/pointer movement.
- [ ] Click or keyboard activation opens the Facility Importer detail.
- [ ] Detail content, architecture nodes, and chapter progression match the selected record.
- [ ] Close and Escape dismiss the modal correctly without losing page position.

### Northstar

- [ ] Row renders in the correct order with matching title, metadata, and copy.
- [ ] Hover background/title/description/CTA/metadata behavior works.
- [ ] Radar technical visual and its internal depth render correctly.
- [ ] Art hover scale works and composes with scroll/pointer movement.
- [ ] Click or keyboard activation opens the Northstar detail.
- [ ] Detail content, architecture nodes, and chapter progression match the selected record.
- [ ] Close and Escape dismiss the modal correctly without losing page position.

### VC Brain

- [ ] Row renders in the correct order with matching title, metadata, and copy.
- [ ] Hover background/title/description/CTA/metadata behavior works.
- [ ] Retrieval technical visual and its internal depth render correctly.
- [ ] Art hover scale works and composes with scroll/pointer movement.
- [ ] Click or keyboard activation opens the VC Brain detail.
- [ ] Detail content, architecture nodes, and chapter progression match the selected record.
- [ ] Close and Escape dismiss the modal correctly without losing page position.

Additional shared checks:

- [ ] Hover a project while scrolling and reversing direction; copy/art motion remains composed rather than overwritten.
- [ ] Desktop rows stick within their tracks; ≤800 px rows no longer stick and remain directly tappable.
- [ ] Architecture nodes activate by hover, focus, and click and update explanatory text.
- [ ] Desktop chapter markers follow Thesis & context → System architecture → Decisions & trade-offs → Verification & outcomes in a sticky rail beside the content grid; at ≤800 px they become a horizontal, sticky, scrollable indicator instead of disappearing.
- [ ] Document progress and detail chapter state remain separate during nested scrolling.

### Case-study content (additive, present only when a project's portfolio.json supplies caseStudyContent)

Each chapter answers one question (shown as a small `caseStudyLabels.questions[n]` prompt when present); verify a rich project (e.g. SynthGraph's real repository data, or Northstar in the dev fixture) shows the right content in the right chapter, never duplicated across chapters:

- [ ] **01 Thesis & context**: overview statement and prose, a two-up evidence row (category, role, data-driven captions), role prose, a Problem block (eyebrow, `narrative.problem` lead, problem prose), then the context/constraints split (falls back to `narrative.constraints`; one column when only one side has content — no empty second column). No arbitrary empty gap before the evidence row.
- [ ] **02 System architecture**: the existing `ArchitectureDiagram` (hover/focus/click activation unchanged) **only when the project has no graph-shaped case-study visual** (a project with one shows the `CaseStudyDiagram` alone, never both), graph visuals as interactive `CaseStudyDiagram`s (hover/focus/click a node: it inverts, unrelated nodes mute, its connections highlight, its responsibility text appears — verify with a real pointer hover and with keyboard Tab, not just `.focus()`), remaining visual kinds via the static block, then architecture prose. No decision statement or decision records here.
- [ ] **03 Decisions & trade-offs**: `narrative.decision` as the chapter statement, the full technical-decisions list (numbered units with rationale/alternatives/implementation/learning where supplied), then implementation prose, the implementation code/summary and the Technical Surface list (from `metadata.stack`, thin-ruled, no boxes).
- [ ] **04 Verification & outcomes**: large result statement (the sole place `narrative.result` appears), a non-card evidence grid (from `metadata.highlights`; a leading numeral/stat renders large with its remainder as a caption, a plain sentence renders as normal body text — check this split visually, not just by element count), then results (summary/metrics/links), learnings, and top-level links.
- [ ] A project without `caseStudyContent` (e.g. Eber, Code Sentinel) renders no `cs-*` elements from `caseStudyContent` itself, but — since `caseStudyLabels` is document-level chrome, not gated on a project's own case study — the evidence row, Technical Surface, and evidence grid still render from baseline `metadata` fields alone; confirm this is the intended, correct elevation of the universal fallback rather than a leak of rich-project chrome onto bare projects.
- [ ] A bare pinned repository (no `portfolio.json`, e.g. FounderX while its metadata is absent) shows its repository name and description only: no literal "summary", "year", "category", "role", "problem", "constraints", "decision" or "result" word in the row or the detail, no empty meta row, and no architecture strip. All four chapters still exist and the rail still advances.
- [ ] A project with a sparse/`not-documented` case study (e.g. Facility Importer) shows the data-driven "no verified outcome" copy, not an invented result, and no empty section headings for absent fields.
- [ ] The chapter rail ("01 THESIS & CONTEXT" … "04 VERIFICATION & OUTCOMES") stays visible throughout scroll as a sticky grid column beside the content (not viewport-fixed), its active item advances naturally with the IntersectionObserver as each chapter centers, and it remains purely informational (not clickable). The four `data-story-step` anchors, nested overlay scrolling, Close/Escape, and focus restoration all work exactly as before.
- [ ] No case-study block overlaps the rail at any width — this should no longer require per-block margin/grid-column fixes, since the rail/content relationship is now a single CSS Grid with a sticky column rather than a fixed-position rail requiring ad-hoc indentation.
- [ ] At ≤800 px: the rail becomes a horizontal sticky scrollable indicator (not hidden), the two-column Problem split and the evidence grid collapse to one column, technical-decision units stack vertically, and architecture diagram node flows reflow vertically — with no horizontal page overflow at any point.
- [ ] Vertical rhythm between chapters and within each chapter looks intentional, not arbitrary — no very large unexplained empty gaps between a chapter's label/statement/body/evidence.

## Experience

Experience (2026-10-02) is a scroll-stepped sticky timeline, not a row list — see `ARCHITECTURE.md`'s "Experience:
scroll-stepped sticky timeline" and `MOTION_SYSTEM.md`'s matching entry for the full mechanism.

- [ ] On entering the section (desktop, ≥801 px), the latest/first entry (by data order) is active by default: its
      year is large/dark/centered in the selector window, and its period/company/role/tech/description render in
      the right-hand panel.
- [ ] Scrolling down through the section advances the active entry forward through the data in order; scrolling back
      up reverses it. Each entry's year becomes centered/large/dark and its content replaces the previous entry's.
      Verify with slow, fast, and reversed-direction scrolling (stepped wheel input, alternating directions,
      repeated crossings of each step boundary) — not just one pass in one direction.
- [ ] The active year sits large/dark/centered between two fixed thin rules; the previous/next years are visible
      above/below it, smaller and lower-opacity; years not adjacent to active are clipped by the selector window,
      not rendered oversized or overlapping.
- [ ] Clicking any year in the selector jumps directly to that entry (no scroll required) and the jump does not get
      reverted by the next scroll-triggered check (a regression caught and fixed during this feature's own
      verification: a click that only sets state without moving scroll position gets immediately overridden back by
      the still-active `IntersectionObserver`).
- [ ] The sticky panel is pinned (does not move with scroll) while stepping through all entries, and releases
      cleanly into normal document flow once the section's full scroll range is exhausted — no visual jump, jitter,
      or stuck/trapped scrolling when entering or leaving the section.
- [ ] The "Read full story" control in the active panel opens the same detail overlay (and, when present, the same
      `story.paragraphs` body copy) this entry has always had; Close/Escape and focus restoration work exactly as
      for Projects/Services. This is the one interaction carried over unchanged from the previous row-based design.
- [ ] When an entry supplies the optional `highlights`, they render as a short evidence row (not a card) beneath the
      description; an entry without `highlights` or without `story` renders identically minus that block (no empty
      block, no stray rule).
- [ ] No horizontal overflow at any width; no overlap between the selector column and the content column.
- [ ] At ≤800 px: the sticky pin and scroll-stepping are both disabled (confirm `.experience-sticky` computes to
      `position: relative`, not `sticky`); the year selector becomes a horizontal row above a full-width content
      panel; tapping a year switches the panel's content; the active year is visually distinguished (not just by a
      color most users won't notice — check for a visible weight/underline difference too).
- [ ] Keyboard: `Tab` reaches each year button and the "Read full story" link in document order; `Enter`/`Space`
      activates them; a visible `:focus-visible` outline appears on the year buttons.
- [ ] Reduced motion: the sticky pin is removed (`.experience-track` height becomes auto, `.experience-sticky`
      becomes `position: relative`) exactly like Hero/Contact already do; the active entry's content is always at
      `opacity: 1` (never caught mid-transition at a lower opacity) whether reached by scroll or by clicking a year.

## Stack

- [ ] Every technology in the data renders exactly once as a brick-wall tile, in data order, numbered from 01, with its category label; the field has no gaps, and every row fills edge to edge (12 columns above 1100 px, 7 from 801 to 1100 px, 2 at ≤800 px).
- [ ] Desktop hover and visible keyboard focus invert the tile to the dark surface, shift the name 6 px and replace the category with the correct “Used in” text; Tab order follows data order.
- [ ] Tile text never clips or leaves its tile, long names get wider tiles, and there is no horizontal page overflow at 1920/1440/1280/1024/768/390/~360 px.
- [ ] Narrow layout (≤800 px) keeps the category label and intentionally hides the reference text.
- [ ] After any change to `usedIn` text or to the stack data order, the longest “Used in” value fits its tile without touching the skill name at 1920, 1440, 1280, 1101, 1100, 1024 and 801 px, and no tile row is a single full-width tile.
- [ ] Changing the stack in `portfolio.json` (add, remove, reorder, recategorize, many skills) changes the wall with no component change.
- [ ] No unintended click action or modal has been added to the informational stack tiles.
- [ ] Tiles reveal once on entering the viewport and stay visible; reduced motion shows them immediately; an idle tile shows only its category (no "Used in" label over it), and hover/focus swaps category for reference instantly.
- [ ] Scrolling the section into view assembles each tile from a displaced, faded position to its exact final brick-wall position with no layout shift; scrolling back up reverses the assembly; stepped/alternating-direction scrolling never leaves a tile stuck mid-transition or snaps it instantly.
- [ ] The direction/magnitude each tile assembles from is consistent across reloads for the same data (deterministic, not random) and does not depend on technology name or category.
- [ ] Hovering or focusing a tile emphasizes it (existing inverted treatment), leaves same-category tiles at full strength, and visibly mutes every other category's tiles; moving focus/hover away clears all emphasis. Keyboard `Tab` focus produces the same three-tier effect as mouse hover.
- [ ] Reduced motion: tiles render directly at their resting position with no assembly animation, but hover/focus category emphasis (including the muted tier) still works exactly as under full motion.
- [ ] No tile ever scales or rotates during assembly or emphasis; travel stays small and opacity never drops low enough to read as the tile disappearing.

## About / Engineering (Decision Lens)

About (2026-10-02) is a directly-interactive principle selector, not static copy — see `ARCHITECTURE.md`'s "About:
Decision Lens principle selector" and `MOTION_SYSTEM.md`'s matching entry for the full mechanism.

- [ ] On entering the section, "Systems" is the active principle by default: its tab is visually larger/darker than
      the other three, and the right side shows its statement, explanation, and 4-item evidence row.
- [ ] Clicking each of the 4 tabs (Features, Systems, Trade-offs, Reliability) selects it: `aria-selected` moves to
      that tab, and the statement/explanation/evidence all update together — never a mismatch where the selector
      shows one principle while the content shows another.
- [ ] Scrolling through the section — slow, fast, in both directions, including repeatedly crossing the section's
      top/bottom boundary — never changes which principle is selected. This is the key distinction from Experience:
      About's interaction is direct selection only, with no scroll-driven advancement at all.
- [ ] Keyboard: `Tab` reaches only the currently-selected tab (roving tabindex — the other three are not in the tab
      order until reached via arrow keys); `ArrowUp`/`ArrowDown` move focus between tabs (wrapping at the ends)
      *without* changing the selection; `Enter`/`Space` commits the focused tab's selection. Hovering a tab must
      never, by itself, change `aria-selected`.
- [ ] A visible `:focus-visible` outline appears on the focused tab.
- [ ] The evidence row always shows exactly 4 items for the active principle, with vertical rules between them and
      no card/box styling around any item.
- [ ] No horizontal overflow at any width; no overlap between the selector column and the content column.
- [ ] At ≤800 px: the selector becomes a horizontal, wrapping tap row above a full-width panel; the active
      principle remains visually obvious (not just by color).

## About / Education progression

Education (2026-10-02) is a scroll-driven two-chapter (Foundation, Depth) crossfade below the Decision Lens
evidence row — see `ARCHITECTURE.md`'s "About: Education progression" and `MOTION_SYSTEM.md`'s matching entry for
the full mechanism.

- [ ] On first reaching the section (minimal scroll into it), Foundation is clearly the emphasized chapter (high
      contrast year/institution/meta) and Depth is clearly muted, not the reverse.
- [ ] Scrolling deeper into the section gradually shifts emphasis from Foundation to Depth — a genuine crossfade
      with a visible transition zone where both read as roughly equal weight, not an instant swap at one scroll
      position.
- [ ] Scrolling back up reverses the same crossfade back to Foundation-emphasized — stepped scrolling, fast
      scrolling and alternating direction repeatedly must never leave the state stuck, reversed incorrectly, or
      desynced from actual scroll position.
- [ ] The progression indicator dot's position along its track always matches the same progress driving the
      chapter crossfade (near the Foundation end early, near the Depth end late).
- [ ] The two-column composition (Foundation left, Depth right, divider/indicator centered) never collapses into a
      carousel, tabs, an accordion, or a vertical timeline on desktop, and the pinned shell releases cleanly at the
      section's start/end with no layout jump into/out of the Decision Lens block above or the Services section
      below.
- [ ] Interacting with the Decision Lens principle selector directly above (clicking a different principle tab)
      never changes Education's scroll-driven state, and scrolling through Education never changes which principle
      tab is selected — the two must stay fully independent.
- [ ] All institution/degree/field/meta content is exactly what `portfolio.json`'s `education` tuple supplies; no
      degree-specific text is hardcoded in the component.
- [ ] No horizontal overflow at any width.
- [ ] At ≤800 px: the two columns stack vertically (Foundation above Depth) with a thin rule between them, the
      progression indicator is hidden, and the content stays naturally readable without the desktop two-column
      geometry being forced onto it.
- [ ] Reduced motion: the pinned shell releases immediately (no extended scroll-locked track), both chapters render
      at full, equal emphasis with no animated crossfade, and the content remains fully readable and keyboard-
      reachable.
- [ ] Reduced motion: tab/content transitions become instant, but selection, keyboard interaction, and the final
      correct layout all remain fully functional; content is never caught mid-transition at reduced opacity.

## Services

- [ ] All five capability rows render in their original order.
- [ ] Hover background sweep, padding, color state, and arrow feedback remain consistent with the baseline; use `MOTION_SYSTEM.md` for effective transition timing.
- [ ] Every row opens its selected detail using pointer/touch or keyboard activation.
- [ ] Each detail displays the correct title/description and working mailto action.
- [ ] When a capability supplies the optional `story.paragraphs`, they render as readable body text below a thin
      rule beneath the lede `description`, same treatment as the Experience detail; a capability without `story`
      renders identically to before.
- [ ] Close/Escape work and scrolling resumes after dismissal.
- [ ] Narrow-screen labels and arrows remain readable and reachable.
- [ ] After selecting each capability in turn and closing it, every row is still visible at `opacity: 1` (not just
      present in the DOM) — this is a regression check for a real bug (2026-10-02): selection used to change
      `service-row`'s `className` string, which let React's own diffing silently clobber the reveal system's
      imperatively-added `is-visible` class, leaving the clicked row permanently invisible but still clickable.
      Selection must stay on a separate `data-selected` attribute, never back on `className`, for any element that
      also carries the shared `.reveal` class.

## Contact / Footer

- [ ] When configured, booking and email occupy equal desktop columns and stack at ≤800 px; absent booking preserves a full-width email row.
- [ ] Booking displays its data-authored label and `15 MIN · CALENDLY`; email, social links and footer remain intact.
- [ ] Booking uses the configured public URL (currently `https://calendly.com/abinashanandab/15min`), `_blank`, and `noopener noreferrer`; keyboard activation opens a new tab without navigating the portfolio away.
- [ ] Booking focus is visible, its arrow is decorative, and accessible text identifies the meeting duration/new tab. Its scene transforms neutralize with reduced motion.
- [ ] With an injected/enabled analytics port, booking emits only `contact_click` / `kind: calendly`, never its URL or personal content; no embedded widget or runtime Calendly request occurs before activation.

- [ ] Dark contact/footer surfaces, availability/location labels, headline, and layered entrance remain intact.
- [ ] Email activates the existing `mailto:alex@example.com` destination, using an available mail handler or browser prompt; do not claim delivery was tested.
- [ ] Email hover inset and social-link underline feedback work; magnetic email tracking is not implemented.
- [ ] LinkedIn and GitHub links target their existing generic home-page URLs in the current browsing context; do not expect personal profiles or new tabs.
- [ ] Contact/social links and footer Back to top can be reached and activated with keyboard/touch.
- [ ] Contact sticky/reflow/reduced-motion fallbacks and footer layout remain consistent with the baseline.

## Modal

Run these checks for project, experience, and capability overlays, including repeated open/close cycles and opening while scroll layers are settling.

- [ ] Opens from the correct trigger with correct content; stale selections do not leak between details.
- [ ] Close button dismisses the active overlay.
- [ ] **Backdrop-close check recorded:** clicking outside detail content has been tested and its actual result recorded. The current full-screen overlay has no backdrop-close handler; record this as a known gap, not a passing “backdrop closes” feature. Test dismissal only if an authorized change adds it.
- [ ] Escape dismisses the active overlay without breaking subsequent reopening.
- [ ] Body scrolling is locked while open; native `.overlay-scroll` remains scrollable.
- [ ] Body scrolling unlocks on close and document position is preserved; no residual scroll trap remains.
- [ ] Entrance/exit container animation works with the existing ease and reduced-motion fallback.
- [ ] Immediate removal of selected content on close matches the documented baseline; do not assume exit content retention exists.
- [ ] Close-focus scheduling and previous-focus restoration are checked in the browser; record any failure rather than assuming success from code.
- [ ] Dialog label, Close accessible name, and visible keyboard focus remain intact.
- [ ] Record the known absence of a focus trap/background inert handling; do not claim accessible-dialog completeness.
- [ ] Close remains reachable and detail text/controls remain usable on every tested viewport.

## Cursor

On fine-pointer desktop above 800 px:

- [ ] Cursor follows pointer without visible lag introduced by the change.
- [ ] `data-cursor` targets display the appropriate contextual state/label; non-targets return to the normal state.
- [ ] Cursor never intercepts clicks or obscures essential interaction feedback.
- [ ] Magnetic Close response works under normal motion and does not fight modal/scroll transforms.
- [ ] Contact email retains its existing hover/scroll behavior; do not expect magnetic tracking, which is not implemented for that selector.

On touch/coarse-pointer devices and narrow layouts:

- [ ] Custom cursor is disabled/hidden and native pointer behavior is restored where applicable.
- [ ] Tapping projects, experience, capabilities, Contact/email, and Close requires no hover state.

## Scroll Motion

- [ ] Document progress tracks top/middle/bottom positions and updates after relevant layout changes.
- [ ] Reveals occur once and retain `.is-visible` after leaving/re-entering; content is not stranded by a reset reveal state. Preserve separate scene-driven opacity changes rather than expecting every layer to remain opaque throughout scroll.
- [ ] Hero grid/art, contact grid, and project backdrop retain their CSS-owned normal-motion opacity; do not expect all written scene-opacity keyframes to be visually applied.
- [ ] Structural content (hero title/summary/meta, section headers, project/service rows, about, contact) settles to full opacity as each section centers and recedes — never to invisible, never below a readable floor — as it scrolls past; this is restored depth, not a regression, and must compose with (not replace) the one-time enter reveal: a layer already revealed must never re-run its entrance transition or go fully transparent. Experience is intentionally excluded from this scroll-linked opacity system entirely — see its own section above.
- [ ] Hovering a project/service row while this scroll-linked opacity is mid-transition does not interfere with the existing hover/cursor feedback.
- [ ] Parallax remains perceptibly layered without jitter, oscillation, unintended snapping, or positional corrections.
- [ ] No visible feedback loop or hover/scroll transform overwrite occurs.
- [ ] No scroll trapping/hijacking occurs; intentional modal body lock always releases after close.
- [ ] Native scrollbar dragging and keyboard scrolling remain responsive.
- [ ] Section boundaries remain coherent during repeated forward/backward crossings, including Experience and transitions into dark overlays/contact.
- [ ] Slow, normal, and deliberately fast wheel/trackpad scrolling feel completely unchanged from native browser behavior (single wheel events at or under ~160px must produce exactly the native scroll amount).
- [ ] An extremely aggressive single wheel/trackpad gesture no longer feels like a teleport through multiple sections, but a sustained sequence of aggressive gestures still reaches the bottom of the page quickly — not noticeably slower than before.
- [ ] Pinch-zoom (`Ctrl`+wheel on a trackpad, or equivalent) is never intercepted or dampened.
- [ ] The open detail overlay's own nested scrolling (`.overlay-scroll`) is never dampened or otherwise affected by the wheel-input change.
- [ ] Keyboard arrows, Page Up/Down, Home/End, and scrollbar dragging are byte-for-byte native — none of them should be measurably affected by the wheel-input change, since none dispatch `wheel` events.

Input stress matrix (record physical versus simulated testing):

- [ ] Trackpad: small slow gestures through the whole page.
- [ ] Trackpad: fast sustained gestures through major boundaries.
- [ ] Trackpad: an aggressive fast flick — confirm it no longer blasts through multiple sections instantly.
- [ ] Mouse wheel: one notch, pause, one notch.
- [ ] Mouse wheel: rapid repeated notches across sections.
- [ ] Mouse wheel: one extreme/aggressive spin — confirm the resulting jump is visibly smaller than the raw gesture would natively produce, while still moving meaningfully.
- [ ] Rapid alternating scroll direction, including alternating extreme and gentle input.
- [ ] Repeated upward/downward boundary crossings.
- [ ] Project hover/pointer movement while scrolling.
- [ ] Detail open/close while parallax is active, followed by nested detail scrolling (confirm the overlay's own scroll is unaffected by wheel dampening).
- [ ] Keyboard (arrows, Page Up/Down, Home, End) and scrollbar dragging, each tested independently of wheel input.
- [ ] Reduced motion: confirm extreme wheel input is still dampened (this is an input-shaping change, not a motion/animation effect) while every existing reduced-motion neutralization still holds.

## Responsive

Test these CSS viewport widths, recording height and zoom:

- [ ] 1920 px — results: __________
- [ ] 1440 px — results: __________
- [ ] 1280 px — results: __________
- [ ] 1024 px — results: __________
- [ ] 768 px — results: __________
- [ ] 390 px — results: __________

At every width, check:

- [ ] No unintended horizontal page/overlay overflow; intentional local scrolling such as the areas-of-interest strip remains usable.
- [ ] Typography is readable and headings, labels, metadata, and visuals are not unintentionally clipped.
- [ ] Columns/stacking, spacing, project structure, and dark contact/footer composition are correct.
- [ ] Interactive targets are usable without overlaps or pointer precision requirements.
- [ ] Modal opening, nested scrolling, Close, and keyboard dismissal work.
- [ ] Navigation matches the displayed desktop/narrow controls.
- [ ] Motion matches viewport strength and sticky/non-sticky rules without exposing incorrect spacing.
- [ ] Resizing/orientation changes refresh geometry without stale scene positions.

Also spot-check just above/below 800 px for layout, and 600/1100 px for motion strength. Do not expect the CSS layout and engine motion breakpoints to coincide.

## Reduced Motion

Enable `prefers-reduced-motion: reduce` before loading, then test switching it at runtime. Check both desktop and narrow/touch layouts.

- [ ] Complex scroll-linked transforms are disabled/minimized; parallax layers have neutral transforms/blur and readable opacity.
- [ ] Reveal content remains visible without waiting for entrances.
- [ ] Extended hero/contact sticky tracks, project sticking, and hero/project overlap are removed.
- [ ] Nonessential transition durations are minimized and native anchor navigation is no longer smooth-scrolled.
- [ ] **Cursor-disabled check recorded:** desktop cursor visibility/following/state has been tested. Current reduced motion does not disable that cursor; record this as a known gap, not a passed disabled-cursor requirement. Narrow/coarse-pointer cursor disabling still works.
- [ ] Engine pointer depth and magnetic contributions are disabled; no new complex cursor effects bypass the preference.
- [ ] Content and information hierarchy remain visible and readable.
- [ ] Navigation remains usable.
- [ ] Modal remains usable, including nested scroll, Close, Escape, lock release, and focus handling.
- [ ] Remaining immediate hover offsets/padding and the unchanged focus timer are recorded accurately; do not claim a completely motion-free baseline.

## Performance

- [ ] Normal and rapid scrolling remain smooth, responsive, and free of new obvious frame drops.
- [ ] No obvious jitter appears during scroll, pointer/hover composition, or overlay transitions.
- [ ] Browser console has no new errors or warnings attributable to the change.
- [ ] A browser performance recording shows no runaway motion loop while idle/settled; no competing loops accumulate after repeated overlay cycles or development remounts.
- [ ] Scroll hot paths do not introduce excessive layout recalculation, forced-layout spikes, or interleaved read/write thrashing; distinguish existing pointer-anchor measurements from new work.
- [ ] No listener/observer accumulation or unnecessary page-wide promotion appears after the change.
- [ ] `/favicon.ico` and the declared SVG icon return valid image assets without 404s; production output includes all Inter subsets, their license, and both icons with correct deployment-base URLs.
- [ ] Applicable `pnpm build` and `pnpm exec tsc --noEmit` results are recorded for code changes; these do not substitute for manual interaction tests.

Results / evidence / known gaps / unperformed checks: __________

## Final Regression Rule

**A feature is not complete until all relevant existing behavior still works.**

- [ ] Requested feature verified against the original request.
- [ ] Relevant existing interactions, motion, responsive behavior, accessibility, performance, and visual hierarchy verified.
- [ ] No unintentional behavior changes or introduced regressions remain.
- [ ] Approved differences, existing limitations, failures, and unavailable verification are documented honestly; baseline gaps are not falsely marked as supported features.
- [ ] `CHANGELOG.md` and relevant architecture/motion documents updated for meaningful authorized work according to `CHANGE_PROTOCOL.md`.

An unchanged known limitation is not a newly introduced regression. A new failure must not be relabeled a baseline limitation to pass review. Do not declare completion with unresolved unintended regressions or claim tests that were not performed.
