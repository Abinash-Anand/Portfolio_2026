# Stability Contract

Revised **2026-12-03** for the schema-driven rebuild (owner authorization: "we are redesigning the entire
application … update the contracts"). The previous contract froze the hand-composed section components, their order
and their internal markup. That is retired: structure, composition and routing now come from configuration
(`SCHEMA_DRIVEN_ARCHITECTURE.md`). What this contract protects is (a) the architecture's guarantees, (b) the visual
identity, and (c) the quality bars for interaction, motion, performance, responsiveness and accessibility.

**MUST / MUST NOT** are binding. **SHOULD** is the default unless a documented, justified exception is needed. The
owner can authorize specific changes; that does not authorize unrelated regressions.

## 0. Locked baseline

Since **2026-12-06** the product at tag `baseline-2026-12-06` is the locked baseline (`BASELINE.md`). Work MUST be
additive: blocks, routes, page sections, tokens, content fields, API endpoints, dashboard screens, migrations and tests
that exist in the baseline MUST NOT be removed, renamed or visibly changed without the owner's explicit approval for
that change. Existing migrations MUST NOT be edited. `tests/baseline-lock.test.mjs` enforces the inventory; the
browser and UX checks enforce look and behaviour.

## 1. Architecture guarantees

- **Configuration is the source of truth.** Pages, routes, navbar, footer, labels and all authored copy/lists live in
  `config/` (or the equivalent API bundle). Components MUST NOT contain authored text, arrays of content, nav items
  or page composition. Tests enforce this.
- **Registry is the only way in.** A node renders only if its `type` is registered with a component and a Zod props
  schema. Unregistered or invalid nodes MUST NOT crash the app: development shows a diagnostic, production skips the
  node and logs once.
- **Validated before use.** Every bundle part (`theme`, `site`, `pages`, `content`) MUST be parsed with the shared
  Zod schemas at build, at publish (API) and before render. Build/publish failures are fatal with the exact path.
- **Tokens only.** Colours, font families, weights and sizes, letter-spacing, line-height, spacing (margin, padding,
  gap), radii, global layers (z-index) and motion durations/easings MUST come from `config/theme.json` via CSS custom
  properties (`--color-*`, `--font-*`, `--text-*`, `--tracking-*`, `--leading-*`, `--space-*`, `--radius-*`, `--z-*`,
  `--ease-*`, `--duration-*`). Stylesheets MUST NOT contain raw values for these. Allowed raw values: `0`, `1px`/`2px`
  hairlines, `currentColor`/`transparent`, local stacking (`z-index` −1…9), element geometry (a single element's
  width, height, offset, transform distance, perspective, blur, grid track sizes) and the reduced-motion `.01ms`
  override. `tests/design-tokens.test.mjs` enforces this. JSON MUST carry semantic tokens only — never CSS, class names
  or style objects; the theme schema rejects anything that is not a plain token value.
- **Declarative actions.** User interactions that cause effects (navigate, open/close an overlay, external link,
  mailto, scroll, submit) MUST be expressed as node `actions` handled by the dispatcher. Components expose triggers,
  not business logic.
- **Source-agnostic.** Rendering MUST be identical for a bundle from repository files and the same bundle from the
  API. Components MUST NOT import from `config/` or know the source; they receive props.
- **Single systems.** One renderer, one router, one dispatcher, one overlay/portal system, one scroll-scene engine,
  one cursor system. New work extends these; it MUST NOT add parallel ones.

## 2. Visual identity

The rebuild MUST keep the current look unless the owner approves a change:

- Editorial typography hierarchy (large headings, readable copy, small uppercase labels), Inter.
- Warm monochrome palette, thin rules, light/dark section contrast, generous whitespace and section rhythm.
- Recruiter-first scanning with deeper technical detail on demand.
- The existing block designs (hero, project rows and case studies, experience timeline, stack wall, principles,
  education progression, services, dark contact + footer).

Moving a design into a registered block MUST be visually identical at the same tokens. Token migrations MUST be
verified by screenshot comparison at desktop and mobile widths.

## 3. Interaction

- Links are real links (`<a href>`) for every route; modified clicks keep native new-tab behaviour; Back/Forward and
  refresh restore the same view; unknown routes show the configured not-found page.
- Overlays (if any remain) use the shared portal: Close and Escape dismiss, focus is restored, the body lock is
  released on close.
- Keyboard: native activation, visible focus, logical tab order, tablist semantics where a block uses selectors.
- Touch users MUST reach every action without hover or the custom cursor.
- New interactions MUST NOT intercept clicks, keys or scrolling intended for other controls.

## 4. Motion

- Motion is opted into per node via `style.motion` (`scene`, `reveal`, `none`) and timed by motion tokens.
- Scroll-linked motion reacts to native scrolling; no scroll hijacking, snapping or custom scroll engines. Two
  exceptions, each exactly this narrow: compressing the part of a wheel delta above 160 px, and wheel inertia (owner
  approved 2026-12-23, from the cinematic prototype): vertical mouse-wheel input eases the page to its target inside
  the shared engine's own frame. Keyboard, touch, scrollbar, sideways gestures, nested scrollers, open overlays and
  reduced motion stay native, and any scroll the engine did not make ends the glide at once.
- Scene progress derives from scroll state and cached, transform-independent geometry; rendered transforms are never
  inputs to later progress.
- Reveals end in a visible state; nothing is stranded invisible.
- `prefers-reduced-motion` MUST be honoured on load and at runtime: content visible, scene layers neutralised,
  extended sticky tracks removed.

## 5. Performance

MUST NOT introduce: competing `requestAnimationFrame` loops (including after StrictMode remounts or route changes),
DOM queries/measurement inside scroll handlers, layout thrashing, leaked listeners/observers, page-wide
`will-change`, or continuous work while scenes are settled. Route changes MUST clean up the previous page's
subscriptions. The schema layer MUST NOT re-validate or re-render whole pages on scroll.

## 6. Responsive

Desktop, tablet and mobile layouts MUST work through resizes and orientation changes without horizontal overflow.
Narrow-screen adaptations of each block (un-pinning, stacking, hidden desktop-only effects) are part of the block and
MUST be preserved when it is migrated. Navigation at ≤800 px MUST keep every route reachable.

## 7. Accessibility

Keyboard navigation, visible focus, contrast, usable touch targets and semantic elements MUST be preserved. Each
route sets a meaningful `<title>` and one `<h1>`. Route changes move focus to the main content and are announced.
Essential functionality MUST NOT depend on hover or pointer precision.

## 8. Regression definition

A regression is any unapproved change that causes: a feature or route to disappear or weaken; wrong content for a
selection or URL; a crash from configuration; jitter, snapping or scroll trapping; broken responsive or
reduced-motion behaviour; an unintended visual change; duplicated infrastructure; or a performance drop.

Completion requires the checks in `AGENTS.md` plus real-browser verification of affected routes. Record what was
verified and how; distinguish simulated input from physical-device testing; never claim verification that did not
happen.
