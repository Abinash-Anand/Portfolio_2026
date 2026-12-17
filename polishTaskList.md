# Polish pass — task list (2026-12-16)

Owner's request (from two screen recordings of the live site, desktop 1920×1020 and an Android phone):

- The phone version is "mostly static": no parallax, no motion. Phone visitors should feel what desktop visitors feel.
- Compare the two experiences and fix the responsiveness issues on both.
- The hero headline ("Owning and shipping scalable, reliable web products end to end.") is too small and light next to
  the project names and the footer's "LET'S BUILD SOMETHING USEFUL." It should have the footer's size, weight and voice.
- Work by hill climbing: change, look, keep what is better, repeat.

Rules that still hold: additive only against `baseline-2026-12-06`; tokens only; one shared scene engine (no new
animation loops, no scroll hijacking); reduced motion keeps every screen still and readable.

## What the recordings show

| # | Where | Finding | Cause |
|---|-------|---------|-------|
| F1 | Phone, everywhere | Scroll layers barely move | The scene engine keeps only 26 % of each layer's travel under 600 px (`strength = 0.26`), 66 % under 1100 px |
| F2 | Phone, products | Project cards are fully static | `@media (max-width: 800px)` sets the title and cover transforms and the copy unmask to `none` |
| F3 | Phone, experience | Static stacked cards; the fourth result sits alone in a second row with its label broken into one word per line | Three-column result grid on a 360 px card |
| F4 | Phone, tab rows (How I engineer, case-study chapters) | Last tab cut at the screen edge with no hint that the row scrolls | No edge fade on the sideways rows |
| F5 | Desktop + phone, hero | Headline set at the title size (44–84 px, line height .94) while project names and the footer use the display size (56–136 px, .83–.90) | `.hero-title` uses `--text-title` |
| F6 | Desktop, hero | Large empty gap between the headline column (max 60vw / 900 px) and the portrait | Copy column narrower than the room it has |
| F7 | Phone, hero | Lines rise from a clipped mask on load; with each authored line wrapping in two, the mask shows half lines | `.hero-line` clips each authored line, which wraps on phones |
| F8 | Phone | Taps give no physical feedback on cards and buttons | No `:active` press state on touch |

## Tasks

- [x] T1 Hero headline at display scale on desktop (size, line height, tracking, weight matched to the footer title),
      fitted to the room beside the portrait so it never collides with it at 1024–2560 px. (F5, F6)
- [x] T2 Hero headline on phones at the phone display size (same as the footer on phones). (F5, F7)
- [x] T3 Phone motion budget: keep most of each layer's travel on phones (engine strength), so the parallax the
      desktop has is felt on touch. Check every scene at the new strength for overlap or clipping. (F1)
- [x] T4 Products on phones: cover drifts and settles, the title rises, the copy unmasks as the card enters — driven by
      the same scene progress, no pin. (F2)
- [x] T5 Experience on phones: cards rise in as they enter; results in a two-column grid. (F3)
- [x] T6 Sideways rows on phones fade at the edge that has more. (F4)
- [x] T7 Touch press feedback on buttons, chips, cards and tiles (token timing). (F8)
- [x] T8 Responsiveness sweep: 320, 375, 412, 768, 834, 1024, 1280, 1440, 1920, 2560 px — no horizontal overflow, no
      collisions, no clipped text.
- [x] T10 Case study pages on phones (2026-12-17): part titles wipe in, blocks rise in as they enter the overlay.
- [x] T11 Hero headline at full width on laptops and desktops (2026-12-17, owner chose option A of two mock-ups): 106 px at
      1440 (footer 130), the footer's 136 px from about 1680; the portrait moves down beside the summary and buttons.
- [x] T9 Checks: tsc, unit, build, e2e, ux:check; reduced motion still flat; CHANGELOG.

## Hill-climb log

Each round: screenshot both layouts → score → one change → screenshot → keep or revert.

Score (0–5 each): hierarchy, rhythm/spacing, motion feel on phone, responsiveness, polish.

| Round | Change | Result | Kept |
|-------|--------|--------|------|
| 1 | Hero at display size, fitted to the room beside the portrait, semibold | 104 px at 1920, three clean lines; tablets fell to 32–44 px | yes |
| 2 | 56 px floor below the fit; leading .90, tracking −.055 | tablets wrap with a lone "WEB" | partly |
| 3 | `text-wrap: balance` per line; phone size fitted to ~13 characters | balanced lines on every size; phone 50 px | yes |
| 4 | Portrait column 24vw → 22vw, gap 96 → 64 | 1440: 70 → 75 px, 1280: 60 → 65 px | yes |
| 5 | Phone strength .26 → .72, `--scene-enter` entrances for project cards | copy revealed late (copy's own `--unmask` overrode the card's) | fixed |
| 6 | Renamed to `--copy-in`, reveal earlier | copy flows in with the card | yes |
| 7 | Experience cards rise in, results 2 columns | — | yes |
| 8 | Sweep 7 routes × 10 widths | one overflow: principle facets at 834 px → two rows | fixed |
| 9 | Four-column facet rule leaked onto phones | scoped to ≥ 1101 px | fixed |
| 10 | ux:check: contrast on cards mid-fade | removed opacity from phone entrances | yes |
| 11 | phone-depth test asserted the old attenuation | portrait keeps full travel; test asserts depth order | yes |

Scores before → after (0–5): hierarchy 3 → 4.5, rhythm 4 → 4, motion on phone 1 → 4, responsiveness 3.5 → 4.5,
polish 3.5 → 4.5. Measured in headless Chromium at phone, tablet and desktop sizes; not on a physical phone.
