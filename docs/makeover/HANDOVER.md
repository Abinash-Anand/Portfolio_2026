# Website makeover: handover

Branch `claude/website-makeover` (65 commits after the approved task list, `makeoverTaskList.md`). Every task in the
index is done except this handover. Frontend only: nothing in `admin/`, `apps/api/` or `src/schema/content.ts`
changed. Nothing is merged and no pull request is open; say when you want one.

All checks were run on the branch: type check, 118 unit tests, 127 browser tests (desktop 1440 and phone 390),
`pnpm ux:check` (layout guard at 320, 360, 390, 768 and 1440 px, axe at 1440 and 390 px, reduced motion, JS budget).
Everything was measured in headless Chromium on a Linux machine without a GPU, never on a real phone.

## What changed, by section

| Section | Board | Now |
| --- | --- | --- |
| Type, spacing, motion | B00 | Nine type sizes (nothing under 11 px), 8 px spacing, 128 / 72 px sections, five motion durations; all tokens in `config/theme.json` |
| Navigation | B01 | Section name beside your name once scrolled, progress line under the bar, MENU button on phones |
| Hero | B01 | Pinned: lines rise, portrait separates from its plates, Products rises over it as a sheet |
| Products | B02A | One pinned scene per project: giant title, framed film, outcome, chips, counting number |
| Experience | B04 | Pinned: rolling year, role list, role card with stat chips; stacked cards on phones |
| Field log | B05 | Event cards; moments slide over the photo on hover |
| Stack | B06 | Filter chips, depth per category, "used in" card beside the wall |
| How I engineer | B07A | Discipline list and evidence panel (replaces the matrix) |
| Principles, education | B08 | Pinned lenses that advance with scroll; rolling year between the chapters |
| Capabilities, contact | B09 | Rows open on hover or focus; contact darkens in, headline word by word, magnetic buttons |
| Case study, event page | B03, B05 | Framed cover film, rising title, decisions that open, drawing timeline, growing next title |
| Projects, events pages | B10 | One item shows as a feature card; several as rows or cards; preview card on project rows |
| Pop-ups | B00 | Rising titles, stat chips |

Bugs fixed on the way: events on home did not open; cover videos showed browser controls; 2 px sideways scroll at
768 px; cursor invisible on dark; overlapping phone labels; `/#contact` did not scroll; the mouse wheel over an open
case study's bar scrolled the page behind it; layout shift on `/projects` and `/about`.

## Numbers

| | Before | After |
| --- | --- | --- |
| Type styles in use | 60 | 14 |
| Elements under 11 px | about 300 | 0 |
| Initial JavaScript (gzip) | 129.7 KB | 124.3 KB (budget 130) |
| Largest paint | 0.77 s | 0.15 to 0.5 s |
| Layout shift | 0 | 0 to 0.035 |
| Interaction delay | | at most 128 ms |
| Frame time while scrolling | | median 16.7 ms (60 fps) |
| Home length, desktop / phone (4 projects) | 12 / 15 screens | 24 / 17 screens |

The home page is longer because of the pinned scenes; with one visible project it is about 6 screens shorter. If it
feels long on your devices, the pin lengths are props in `config/pages/home.json` (`project_scenes.length`) and in the
blocks (hero 180, experience 60 per role, principles 240, education 120, engineering 140 svh).

## Before it goes live: three things to know

1. **Pages you customised in the dashboard keep their published copy.** A build uses the dashboard's published
   `site.json` and any page you edited there (`scripts/build-content.ts`, `presentationFor`); theme tokens are merged
   automatically. If you edited Home, About or the site chrome in the dashboard, those pages will not show the new
   layout until they are republished from the repository defaults. Every new option is optional, so an older published
   page still renders (with the old behaviour for that option).
2. **The API learns two new block types** (`pinned_scene`, `project_scenes`) from `src/registry/registeredTypes.ts`.
   Merging to `main` redeploys Render and Vercel together, so nothing to do, but publish pages from the dashboard only
   after the Render deploy has finished.
3. **Nothing needs new environment variables, keys or a database change.**

## Content to fill in the dashboard (placeholders today)

- SynthGraph: the outcome line is test text; add its headline result (shown counting up in the Products scene).
- SynthGraph cover film: alt text.
- Hack-Nation event: notes, moments and photos; its cover is a SynthGraph screenshot today.
- How I engineer: Frontend engineering and DevOps have no written evidence yet, so they read "evidence to come". Add a
  highlight with that discipline and an evidence level on the project that shows it.
- Experience highlights read best as "figure + words" (for example "200+ records processed"); those become stat chips.

## What to try on a real phone

Not tested on a physical device. Worth five minutes on an iPhone (Safari) and an Android phone (Chrome):

- Scroll the home page from top to bottom at normal speed and with a fast flick: no jumps, no stuck sections.
- The MENU button: opens, a link closes it, the page scrolls to the section.
- Tap a stack tile (the "used in" card fills), a capability row (pop-up opens), a field-log card (event page opens).
- A case study: the pause button on the cover film; scrolling inside it never moves the page behind.
- Turn the phone sideways on the home page: nothing should pin on a short screen.
- Turn on Reduce Motion (iOS Settings, Accessibility, Motion): everything is still there and still.
- Low Power Mode or Data Saver: films show their poster.

## Where things are

- Task list and log: `makeoverTaskList.md`. Audit: `docs/makeover/AUDIT.md`. Change log: `CHANGELOG.md`.
- Boards: the "Portfolio makeover" canvas (B00 to B10).
- Before/after screenshot sheets: `pnpm build && pnpm ux:sheets after` (and `UX_SHEETS_REDUCED=1` for reduced motion);
  `test-results/sheets/index.html` puts them side by side.
