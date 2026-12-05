# Redesign task list

The ordered list of work for the recruiter-focused redesign (started 2026-12-04). `taskList.md` is the finished
schema-driven rebuild and stays as its record. This file says *what*, *in which order* and *when it is done*.

**New agent? Start with `docs/redesign/HANDOFF.md`**, then come back here.

Status: `todo` · `doing` · `done` · `blocked` (reason in the log) · `owner` (needs the owner's content, accounts or
decision).

References (all in `docs/redesign/`):

| File | What it is |
| --- | --- |
| `HANDOFF.md` | Start here: context, setup, rules, how to verify |
| `SPEC.md` | What to build, with measurements: §1 home page (Phase B), §2 project and event pages (Phase E), §3 motion tokens |
| `AUDIT_FINDINGS.md` | Findings H1–H5, M1–M7, L1–L3 and the copy table, as text |
| `portfolio-ux-audit.html` | The same audit with screenshots |
| `portfolio-concepts.html` | Prototype: first screen, projects, evidence (Phase B) |
| `project-concepts.html` | Prototype: the 10 standard parts of a project page (tab "Standard parts") |
| `combined-concepts.html` | Prototype: the approved project and event pages (Phase E) |

## Loop protocol (read this first, every iteration)

1. Pick the first task whose status is `doing`, else the first `todo` whose dependencies are `done`. If none is left
   (only `done`/`owner`/`blocked`), go to step 9.
2. Set it to `doing` (commit nothing yet).
3. Read **only** what the task's *Refs* name plus the code it touches. `AGENTS.md` rules always apply: schema-driven,
   tokens only, declarative actions, validate everything, keep the editorial monochrome look. For UI tasks, open the
   referenced prototype in a browser and read the referenced `SPEC.md` section.
4. Plan in a few lines (affected layers and risks), then implement the smallest complete change.
5. Verify, and record the results in the log line:
   - `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, `pnpm test:e2e`; for API/dashboard work also
     `pnpm test:api` and `pnpm test:e2e:dashboard` (database: `docker compose up -d postgres`).
   - `pnpm ux:check` (after `pnpm build`): public JS budget, axe on every page at 1440 and 390 px, page length with and
     without reduced motion, long tasks while scrolling. It must not get worse than the baseline in `HANDOFF.md`;
     after A.0 it must pass with 0 violations.
   - **Look at it:** screenshots of the changed screens at 1440×900 and 390×844 (Playwright), compared with the
     prototype; keyboard path through the change (Tab, Enter, Escape) with focus visible; the same screens with
     reduced motion: all content visible, nothing moving.
   - Add or update e2e tests for new behaviour (`e2e/`).
   - Review your own diff before committing: AGENTS.md rules (no copy, lists or raw CSS values in components; tokens
     only), Zod schema for every new prop or field, no dead code, no sample content shipped, error and empty states.
6. Update the docs the task names, add a `CHANGELOG.md` entry, set the task to `done`, add one log line (≤ 2 lines).
7. Commit (one commit per task, message `R<id>: <title>`), push to the working branch. **Never push to `main`.**
8. Continue with step 1.
9. Finish: run the full suite once more, write the final log line, and tell the owner what changed and what needs
   their action.

**Content changes go to both sources.** `portfolio.json` (repository root) is the repository source; once
`PORTFOLIO_SOURCE=api`, the dashboard's published documents are. A new content field needs: the Zod schema
(`src/schema/content.ts`), `portfolio.json`, the API document/migration (`apps/api/`), a dashboard form field
(`admin/forms/`), and the shadow-build parity check.

**When stuck:** an owner decision or content marks the task `owner`/`blocked` with the reason in the log; continue with
the next task that does not depend on it. Defaults that are not the owner's call go under *Decisions taken by the loop*.
Never invent content (numbers, roles, events, principles) to fill a layout; leave the part out.

## Owner decisions (fixed)

- **First screen:** concept B, *Index hero* (name, role, statement, availability, actions; the three projects with
  their outcome and headline number; small portrait).
- **Projects:** concept A, *Outcome rows* (outcome, role, stack and headline number always visible; no sticky
  stacking; nothing hidden behind hover).
- **Evidence:** concept B, *Numbers first* near the top of home, and concept C, *Stack by depth*, in place of the stack
  wall. The "How I engineer" matrix moves to `/about` and shows only evidence that exists.
- **Micro-interactions wanted:** hover/focus previews of a project or event with its image or video, calm and
  precise (Apple-like) within the existing identity. Designed first (Phase C), then built.
- **Case studies by layer:** a case study can be read by layer (frontend, backend, data, deployment …) by clicking or
  by scrolling. Designed first (Phase C), then built.
- **Projects and events: combined direction** (2026-12-04, prototype `docs/redesign/combined-concepts.html`):
  - Hover: the floating preview card that follows the pointer (from B); keyboard focus places it beside the row;
    phones get a bottom sheet on tap.
  - Open: the title travels from the row into the page header.
  - Inside: a sticky contents index on the left (from A), layers nested under Architecture; a chip bar on phones.
  - Architecture: the exploded 3D stack (from C) beside the layer chapters: layers fly in, separate on scroll,
    scrolling lights the layer being read, clicking a layer brings its chapter up on the right.
  - Events use the same pattern: preview, index (Overview, Moments, Outcome, Related project) and a stack of photos
    and clips as moments.
  - The 10 standard parts from `docs/redesign/project-concepts.html` apply; empty parts are left out.
- **Images and videos** on events and projects (Phase D).
  - **Video storage: Cloudflare R2**, served from the owner's own domain (e.g. `media.<domain>`), not `r2.dev`.
    Chosen for free egress: every play of a video is egress. (2026-12-04)
  - **Images** stay in PostgreSQL like the CV (small, copied into the site at build time), unless D.1 finds a reason
    to put them in R2 too.
  - **Compression happens in the dashboard, in the owner's browser, before upload**: trim, scale (720p previews,
    1080p demos), strip audio from previews, extract a poster frame. The API never handles large video files; the
    browser uploads the small result straight to R2 (signed upload URL). Upload from a laptop; record at 1080p 30 fps.
  - Videos are for viewing, not downloading: no download button or context menu. (Browsers can always save what they
    play; this only stops casual saving.)
- The editorial, monochrome, spacious identity stays.

---

## Test reliability

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| RB.0 | done | **Dashboard e2e reuses the signed-in session** | `e2e-dashboard/dashboard.spec.ts`; auth rate-limit tests | Sign-in tests remain intact; other dashboard tests reuse saved session state; two dashboard e2e runs and API rate-limit tests pass |

## Phase A — Fixes and copy (no new design)

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| R0 | done | **Windows compatibility for tests and UX checks** | `tests/helpers/app.mjs`; `scripts/ux-check.mjs` | Test mock paths use POSIX separators and UX preview starts Vite via Node on Windows |

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| A.0 | done | **Fix the existing contrast failures** found by the `pnpm ux:check` baseline (see `HANDOFF.md`): inactive principle tabs on `/about` and home (2.26–3.64 : 1), plus every other node it lists. Text that is faded mid-animation counts | `pnpm ux:check` output; `config/theme.json`; component CSS | `pnpm ux:check` reports 0 axe violations on every page at both widths |
| A.1 | done | **H5 bug:** the `/projects` page heading sits under the navbar. The `.projects` overlap (`margin-top:-18svh`) is meant for home only | `src/index.css` `.projects`; `config/pages/projects.json` | Heading fully visible at 1440 and 390 on `/projects`; home unchanged; e2e asserts the heading is below the navbar |
| A.2 | done | **Copy pass** from the audit's copy table: headings, intros, buttons, contact, footer; one word per idea (no repeated "shipped"); no instructions like "Scroll to explore"/"Hover…" (L1); consistent section numbering or none (L2); education years "2020–2024" (M7) | `AUDIT_FINDINGS.md` copy table; `portfolio.json`; `config/site.json` | Every row of the copy table is applied or recorded as declined; dashboard published copy updated through the same fields |
| A.3 | done | **Readability (M2, M3):** scroll-linked fades end at full opacity once a heading is in view; metrics and highlights use a readable size and the ink colour (tokens, not raw values) | `useParallaxEngine.ts`; `config/theme.json`; `MOTION_SYSTEM.md` | No visible text below full opacity when its section is in view; metric text ≥ 14 px and ≥ 4.5 : 1 |
| A.4 | done | **Incomplete projects (H3):** a project without a summary is not listed on the site; the dashboard marks it "Incomplete: not shown on the site" | `ProjectList.tsx`; `admin/Projects.tsx`; content schema | FounderX does not appear until it has a summary; the dashboard says why |

## Phase B — Build the chosen concepts

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| B.1 | done | **Content: outcome and headline result per project.** Optional `outcome` (one sentence) and `result` (`{ value, label }`, e.g. "230+", "automated tests gated by CI/CD") on projects; dashboard fields; initial values from today's highlights | `src/schema/content.ts` `ProjectMetadataSchema`; `admin/forms/content.ts`; API migration | Schema, repo content, API and dashboard carry both fields; shadow build passes |
| B.2 | done | **Index hero (concept B)** as a hero variant: statement, one-line facts, availability, *See projects* and *Download CV* (shown only when a CV is uploaded), small portrait, the featured projects with outcome and result | `SPEC.md` §1.1; `portfolio-concepts.html` → First screen → B; `src/blocks/Hero.tsx`; `config/pages/home.json` | First screen at 1440×900 and 390×844 shows name, role, availability, an action and at least the first project with its result |
| B.3 | done | **Outcome rows (concept A)** for home and `/projects`; remove the sticky stacking of project rows | `SPEC.md` §1.2; `portfolio-concepts.html` → Projects → A; `src/blocks/ProjectList.tsx`; `src/index.css` | Outcome, role, stack, result visible without hover; projects section ≤ 1.5 screens on desktop for 3 projects |
| B.4 | done | **Content: results list.** A `results` list in the site document: `{ value, label, source }` where source names a project or role; dashboard form | content schema; `admin/` | Results validated (source must exist); editable in the dashboard |
| B.5 | done | **Numbers first (concept B)** block on home after the hero: each result large, with label and source linking to the case study or role | `SPEC.md` §1.3; `portfolio-concepts.html` → Evidence → B; new block + registry; `config/pages/home.json` | Block registered with a Zod props schema; numbers readable on mobile (2 columns); links work by keyboard |
| B.6 | done | **Stack by depth (concept C)** replaces the stack wall: each tool gets a `depth` (daily, shipped with, familiar); where it was used shown inline | `SPEC.md` §1.4; `portfolio-concepts.html` → Evidence → C; `src/blocks/StackWall.tsx`; content schema; dashboard | No hover needed to see usage; 3 tiers; dashboard sets depth |
| B.7 | done | **Evidence matrix on `/about`:** fed by highlights tagged with discipline and evidence; disciplines without evidence collapse into one line instead of repeated "evidence to come" (H4) | `SPEC.md` §1.5; `src/blocks/EngineeringMatrix.tsx`; `config/pages/about.json`, `home.json` | Mobile shows no repeated placeholder; home no longer shows the matrix |
| B.8 | done | **Motion budget (M1):** shorten scroll scenes (experience, education, contact) so home is ≤ 12 screens on desktop; parallax kept where it helps reading, removed where it only adds length | `useParallaxEngine.ts`; `MOTION_SYSTEM.md`; audit motion script | Page length measured before/after; no long task > 50 ms while scrolling in the profile; reduced motion unchanged |
| B.9 | done | **Case study opening (M5):** replace the grey placeholder visual and the 44 px text wall with a short summary, role, result and stack, then the story | `src/blocks/CaseStudy.tsx`; `SPEC.md` §2.1 | Superseded by E.4, which owns the case-study cover and layout |

## Phase C — Design first: micro-interactions and case studies by layer

Each task produces clickable prototypes with real content (desktop + phone), 2–3 directions and a recommendation, then
stops for the owner's choice. Build tasks are added after the choice.

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| C.1 | done | **Hover previews** for project rows and events: on hover or keyboard focus a preview of the image or muted, looping video appears (directions e.g. cursor-following card, row expands in place, side panel); touch behaviour (tap to preview, second tap opens); reduced-motion and data-saver behaviour | — | Prototype sent; owner picks a direction |
| C.2 | done | **Case study by layer:** frontend, backend, data, testing, deployment … readable by click or scroll (directions e.g. tabs, sticky layer index with scroll, clickable architecture diagram that opens the layer) | — | Prototype sent; owner picks a direction |
| C.3 | done | **Project section: standard parts and presentation.** Prototype `docs/redesign/project-concepts.html` sent 2026-12-04: the 10 standard parts plus three directions (A long read with layer index, B explorer with floating preview and tabs, C exploded 3D stack). Owner chose a combination (see Owner decisions) | — | Owner's choice recorded |
| C.4 | done | Add the build tasks for the chosen directions (Phase E) | owner's choices | Tasks added with refs and done-when |

## Phase E — Build the combined project and event pages

The prototype `docs/redesign/combined-concepts.html` is the reference for look, motion and phone behaviour. Every
part is a registered block with a Zod props schema, fed from content; motion uses the shared engine and motion tokens.

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| E.1 | done | **Content model for the standard parts:** per project `tiers` (name, components, connection label), `layers` (name, title, what, stack, points, code), `principles` (statement, where applied, evidence), `learnings`; per event `challenge`, `moments` (when, title, text, media ref); migration from today's `caseStudyContent`; dashboard forms | content schema; `admin/forms/content.ts`; API migration | Dashboard e2e fails twice while locating the newly added moment's `When` field; exact error recorded in the log. |
| E.2 | done | **Floating preview** for project and event rows: follows the pointer with easing, beside the row on keyboard focus, bottom sheet on touch; nothing essential only on hover | `SPEC.md` §2.2; `combined-concepts.html` (hover the lists); `src/blocks/ProjectList.tsx`, `src/blocks/EventsList.tsx` | Works by mouse, keyboard and touch; reduced motion shows it without movement |
| E.3 | done | **Title transition on open** (row title → page header) with a plain fade fallback | `SPEC.md` §2.3; `combined-concepts.html` (open a row); `src/blocks/CaseStudy.tsx`; router | No layout jump; focus moves to the page; Escape and Close return focus to the row |
| E.4 | done | **Case-study layout:** cover, results, sticky contents index (chip bar on phones) following the scroll, standard parts in order, empty parts left out | `SPEC.md` §2.1, §2.4; `combined-concepts.html`; `src/blocks/CaseStudy.tsx` | All 10 parts render from content; index works by keyboard; every part linkable |
| E.5 | done | **Exploded stack block:** planes fly in once, separate on scroll, light up with the chapter in view, clicking a plane brings its chapter; flat list with reduced motion; no long tasks while scrolling | `SPEC.md` §2.5; `combined-concepts.html` → Architecture / Moments; `useParallaxEngine.ts`; `MOTION_SYSTEM.md` | Same block used for project layers and event moments |
| E.6 | done | **Event page:** same layout with Overview, Moments (photo/clip stack), Outcome, Related project | `SPEC.md` §2.1, §2.6; `combined-concepts.html` → Events; `src/blocks/EventsList.tsx`; D.3–D.5 for real media | Opens from the Field log; related project opens its case study |

## Phase D — Images and videos

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| D.1 | done | **Design the media model** (`docs/redesign/MEDIA.md`): `media` on projects and events (`image` or `video`, alt text required, poster and captions for video, dimensions); R2 bucket layout, signed upload URLs issued by the API, public delivery from the custom domain with caching; in-browser compression pipeline for the dashboard (encoder choice, size targets, trim UI, memory limits); performance rules (lazy load, responsive sizes, poster first, no autoplay with reduced motion or data saver) | `SPEC.md` §2.6; `lowLevelArchitecture.md` §20; `highLevelArchitecture.md` §11; owner decisions above | Design written, including what the owner must set up in Cloudflare |
| D.2 | owner | **Cloudflare setup:** domain added to Cloudflare, R2 enabled, bucket created, custom domain connected to the bucket, API token for uploads (stored only in Render) | D.1; O.6 | Bucket reachable at the custom domain |
| D.3 | done | **Images:** upload in the dashboard, validation (type, size, alt text), resized web formats at build, rendered in events and projects | D.1, D.2 | Upload → publish → image on the site; e2e covers it |
| D.4 | done | **Video compression in the dashboard:** pick a file, trim, compress in the browser, show the result size, then upload to R2 | D.1, D.2 | A 4K phone clip becomes a preview of about 1–2 MB; the API never receives the original |
| D.5 | done | **Videos on the site:** poster, captions, played in hover previews and case studies, never autoplay with reduced motion or data saver; no download button | D.4; C.1 | Video plays muted in preview; reduced motion shows the poster |

## Phase F — Fix and redo (owner review, 2026-12-05)

The owner reviewed the live site and found phases A–B far from the prototypes. A side-by-side review (main built
locally, 1440×900 and 390×844, against `portfolio-concepts.html` and `combined-concepts.html`) found the problems
below. **Redo the visual and layout work of A.2, A.3, B.2, B.3, B.5, B.7 and B.8 to match the prototypes exactly**;
keep the plumbing that works (R0, A.0, A.1, A.4, B.0, B.1, B.4, B.6 data, and all of Phase E and D) but re-check it.
Read `docs/redesign/NEXT_SESSION.md` first: access, testing and how to report.

Every F task is done only when: screenshots of every changed page at 1440×900 and 390×844 match the prototype
(compare them side by side, not from memory); no text box overlaps another section; no element is wider than the
viewport at 320, 360 and 390 px; reduced motion shows everything; `pnpm ux:check` passes with 0 violations.

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| F.0 | done | **Layout guard in `pnpm ux:check`:** fail on any text element overflowing the viewport (320/360/390/1440), on text boxes of different sections overlapping, and print page length per page; make before/after screenshot sheets of every page for the owner | `scripts/ux-check.mjs` | The current `main` fails it on the problems listed here (proves the guard works) |
| F.1 | done | **Page headers:** remove the duplicated in-page menu (HOME · PROJECTS · …) under every page title; one name per page everywhere (navbar says *Projects*, not *Work*) | `config/pages/*.json`, `config/site.json`, page-header block | No page shows a second menu; navbar, footer and titles use the same names |
| F.2 | done | **Home hero = concept B exactly:** short statement (3 lines at 1440), one facts line, availability, *See all projects* and *Download CV* (when a CV exists), portrait top-left of the right column with *Selected work* under it, numbered rows 01–03 with outcome and result; phone version as the prototype's Phone 390 | `portfolio-concepts.html` → First screen → B (Desktop and Phone 390); `SPEC.md` §1.1 | Side-by-side match at both sizes |
| F.3 | done | **Results redo (B.5):** at most 4–6 strongest results (content decides which and the order; no hard-coded list), one ruled row or list, no boxed grid, no number already shown in the hero; compact on phones | `portfolio-concepts.html` → Evidence → B; `SPEC.md` §1.3 | Matches the prototype; no repeated numbers on the first two screens |
| F.4 | done | **Home flow and length (B.3, B.8):** the three projects appear once on home (hero rows), then a link to `/projects`; remove the dead gap and the right-pushed "The problem, the decisions, the result." heading; home ≤ 8 screens at 1440 and ≤ 9 at 390 (now 14 on phones) | `SPEC.md` §1.2, M1 in `AUDIT_FINDINGS.md` | `ux:check` page length within target; no blank screen while scrolling |
| F.5 | done | **About redo (B.7):** principles block and *How I engineer* no longer overlap; same paper background as every page; evidence as the one-line-per-discipline list (Evidence → A), disciplines without evidence in one line; no empty matrix or blank FounderX column; education compact (no oversized years, no stray dot) | `portfolio-concepts.html` → Evidence → A; `SPEC.md` §1.5 | Side-by-side match; layout guard passes |
| F.6 | done | **Projects, experience, contact pass:** spacing, type sizes and metric size per the prototype (row metric smaller than the title); no large empty gaps | `portfolio-concepts.html` → Projects | Side-by-side match |
| F.7 | done | **Case study and event title on phones:** the cover title overflows by 8 px at 390 (e.g. SYNTHGRAPH); fit long titles at 320–390 without breaking words | `src/blocks/CaseStudyView.tsx`, `EventDetailView.tsx`, `src/index.css` | No overflow at 320/360/390 |
| F.8 | done | **Copy and readability re-check (A.2, A.3)** against the audit's copy table; no weak results ("100% test suite passing") promoted to headline numbers | `AUDIT_FINDINGS.md` copy table | Owner-facing list of copy changes in the log |
| F.9 | done | **Video does not show on the live site** after upload and publish: check the published snapshot, the live bundle, the video/poster URLs on `media.abinashanand.de` (200?), and the case-study cover; root-cause and fix with a test | `docs/redesign/MEDIA.md`; `src/blocks/Media.tsx`; `scripts/build-content.ts` | The owner's uploaded clip plays on the case-study cover and in the hover preview |
| F.10 | blocked | **R2 404s (~3.2k on `media.abinashanand.de`):** read Cloudflare analytics (read-only token) for the paths; if bots, give the owner the WAF rule (they apply it) | Cloudflare API | Cause named with evidence; rule handed over |
| F.11 | blocked | **Media end to end against the TEST bucket:** local API with `R2_TEST_*`, compress, upload, publish, build, play in a browser | `NEXT_SESSION.md` access | Real upload and playback verified; production bucket untouched |
| F.12 | done | **Finish:** full suite, before/after screenshot sheets for the owner, one summary of what changed; open a PR to `main` only when the owner asks | — | Owner has the summary and the sheets |

## Owner content (any time; the site improves as these arrive)

| ID | Status | Task |
| --- | --- | --- |
| O.1 | owner | Fill in FounderX (summary, category, role, highlights) or mark it hidden |
| O.2 | owner | Upload the CV in the dashboard |
| O.3 | owner | Tag highlights with a discipline and evidence level (feeds the matrix and results) |
| O.4 | owner | Check the results, outcomes and stack depths the loop pre-filled (B.1, B.4, B.6) |
| O.5 | owner | Vercel: `PORTFOLIO_SOURCE=api` and `PORTFOLIO_BUILD_TOKEN`; delete `PORTFOLIO_GH_TOKEN`; redeploy |
| O.6 | owner | **Custom domain:** buy it, put its DNS on Cloudflare (needed for the R2 custom domain), point the site at Vercel. Moving the site address also means: update `PUBLIC_SITE_ORIGIN` on Render, and passkeys belong to a host name, so sign in by email once on the new address and add passkeys again |

## Decisions taken by the loop

(Defaults chosen without the owner, for review.)

- A.4: an incomplete project (no summary) is hidden from the site rather than shown half-empty.
- E.4: the case study is lazy-loaded (its own chunk, prefetched when the browser is idle), which keeps the first page load at 127 KB. The four-chapter labels (`storySteps`, `sectionLabels`, `questions`) are no longer rendered; they stay in the content contract for compatibility and can be removed later. Old four-chapter CSS is left in place for a later cleanup.
- D.3: one image size (WebP, ≤ 1600 px wide) rather than a `srcset`; uploaded images are named `<name>-<sha8>.webp` so two photos never collide in `/media/`. An image used in content cannot be deleted from the file list.
- E.6: event pages have no static share page or social card yet (projects do); `/events/<slug>` falls back to the app on Vercel and nginx. Moments have no media until Phase D; their planes show the time and title.
- E.3: implemented with the Web Animations API rather than the View Transitions API: the overlay is an in-page layer, not a navigation snapshot, and the WAAPI version works in every browser. The row creates the travelling copy at click time (main bundle, ~0.5 KB); the lazily loaded case study animates it into place.
- E.5: chapters are not dimmed while another is current (the spec's 45% dimming would drop body text below 4.5 : 1); the active plane and the contents index carry the state instead. The stack's separation uses the scene engine's `--scene-progress` in CSS, with no scroll handler of its own.
- E.2: until Phase D adds media, the preview shows what the row does not: a project's architecture tiers or an event's moments; rows without either get no preview. Touch gets no preview or bottom sheet yet (phone rows already show everything); the sheet arrives with media in D.5.
- A.2: used verified project highlights for the proposed result copy; omitted the Eber employer attribution because the repo does not support it; omitted CV download wording while `resume` is null (O.2); education year ranges are formatted from existing date fields and `endIsExpected`.
- A.4: keep summaries optional in the shared content schema so drafts remain editable; the public list requires a non-empty summary, and the dashboard explains incomplete visibility.

- B.1: reuse the existing JSONB project metadata and shared Zod validation, so no SQL migration is needed; headline results use only existing measured highlights, and Eber has no numeric headline result until evidence is supplied.
- B.3: Eber's non-numeric “Live” result is a concise rendering of the existing verified WebSocket tracking highlight; no unsupported numeric result was added.
- B.4: result sources use typed project/experience references; existing result values come only from verified highlights, and older v3 documents/API databases default to an empty list without a content reimport or database migration.
- B.2: use existing verified role, facts, outcomes, and result labels; show a CV action only when the repository has a published resume; expose the existing featured flag in the dashboard instead of inventing new project content. Keep the requested Playwright browser cache in `.pw-cache/` and ignore that local cache in Git.
- B.5: use only the existing validated results list; make role-source links deep-link to their experience timeline entry. The test-only fixture results reuse its existing project result, benchmark metric, and role start year; production content is unchanged. Direct project URLs return focus to the first matching home source link, which is the new result tile when present.
- B.6: leave production technology depths unset until O.4, so current tools use the backward-compatible “Shipped with” default rather than guessing the owner's proficiency. Keep all three tier headings visible even while tiers are empty; store their approved labels in the page JSON. Use the existing JSONB content with shared Zod validation, so no database migration is needed.
- B.7: keep the desktop matrix's complete tagged/evidence marks. On mobile, show project links only where written evidence exists and group all tag-only disciplines into one “Also worked on” line; keep that label in the about page JSON.
- B.8: use 55svh per Experience marker, 90svh for Education, and 90svh for Contact to meet the 12-screen desktop cap while retaining enough room for the sticky reading panel; keep Contact's grid static and preserve the existing text/education motion. Keep phone and reduced-motion layouts unchanged. These are allowed single-element geometry values, not design tokens.
- E.2 (in progress): use one theme shadow token referencing ink and one spacing token for the floating preview width; leave the row source content intact and defer preview interactions/media rendering until the component work.

- F.1: phones keep page navigation through a *Menu* disclosure in the navbar (labels in `config/site.json`), since the removed in-page menu was their only page menu; the prototypes do not show phone navigation. Migration 0013 renames only the untouched default "Work".
- F.2: the hero's availability is the last sentence of the facts line (prototype B has no separate availability line); `openProjectLabel` stays accepted (optional, unused) so home pages stored in the dashboard keep validating. The API fills tokens missing from a stored theme from `config/theme.json`.
- F.3: the Evidence → B prototype draws a boxed six-tile grid; the owner's F.3 review asks for one ruled row and no boxed grid, so the owner's text wins (same values, order and source links as the prototype). Which results show is the content order plus a `limit` of 6; a hero row's number is skipped by matching project and value.
- F.4: to reach ≤ 8 / ≤ 9 screens the principles and education block left home (it is the `/about` page's content); services stay on home. Navbar items always open their pages. Unit tests that need every project row render the home page with the projects page's blocks appended (`homeWithPages`).
- F.5: with today's content no discipline has written evidence yet (O.3), so `/about` shows only the "Also worked on" line under *How I engineer*; rows appear as the owner tags evidence. The engineering block's `caption` prop stays accepted (optional) for stored about pages. Empty stack tiers keep their headings (B.6 decision, unchanged).
- F.6: the prototype draws the row metric larger than the title; the owner's review asks for it smaller, so the metric is 40 px against 44 px titles. Unused `project-title` and `service-title` tokens removed.

## Log

- 2026-12-04: list created from the audit and the owner's choices (B / A / B + C) plus the hover-preview, layered case
  study and media requests.
- 2026-12-04: owner chose the combined direction for projects and events; prototype `combined-concepts.html` sent; Phase E planned.
- 2026-12-04: project section prototype (standard parts + 3 directions, animated) sent; covers most of C.1 (hover) and C.2 (layers) for projects.
- 2026-12-04: owner chose Cloudflare R2 on their own domain for video, compression in the dashboard (Phase D updated).
- 2026-12-04: R0: tsc, 88 unit tests, build and 55 public e2e pass; UX is 125.3 KB gzip, 0 long tasks, and contrast counts match HANDOFF §4 (9/6, 3/4, 21/18; other pages 0).
- 2026-12-04: A.0: muted text and scroll-linked text layers remain fully opaque; tsc, 88 unit tests and build pass; UX is 0 axe nodes at both widths on all routes, 125.3 KB gzip, 0 long tasks, baseline page lengths unchanged.
- 2026-12-04: A.1: scoped the negative project overlap to home; tsc, 88 unit tests, build, targeted desktop/mobile and full serial e2e pass; UX 0 violations, 125.3 KB gzip; `/projects` desktop 3.6 screens (+0.1), home unchanged.
- 2026-12-04: A.2: applied sourced recruiter-focused copy, removed interaction instructions and numbering, formatted education ranges; tsc, 88 unit tests, build and UX pass (0 violations); targeted desktop/mobile e2e passes, full serial suite follows before commit.
- 2026-12-04: A.3: section headers and experience content no longer fade; experience/case-study result labels use ≥14px ink-readable tokens; tsc, 88 unit, build and UX pass, 0 violations, 0 long tasks, JS 125.3 KB.
- 2026-12-04: A.4: incomplete projects are filtered from public rows; dashboard marks them; tsc, 88 unit, build, 24 API and 9 dashboard e2e pass; public UX/e2e final checks run before commit.

- 2026-12-04: B.1 added validated project outcomes and headline results to repository content, API-backed metadata and dashboard editing; the shadow build matched the repository snapshot.

- 2026-12-05: B.2 reverted and blocked after two dashboard e2e attempts failed with API ThrottlerException: Too Many Requests; the final run timed out waiting for the experience Start field (6/9 dashboard tests passed). Resume after the dashboard test request budget is isolated or adjusted without weakening rate-limit coverage.
- 2026-12-05: B.3 replaced hover-dependent project rows with complete outcome, role, stack and result details; removed sticky stacking. TypeScript, 91 unit tests, build, targeted keyboard/reduced-motion e2e and full serial public e2e (61 passed, 3 skipped) pass; UX is 0 axe violations, 125.3 KB gzip and 0 long tasks. Three-project section measures 1.47 desktop screens on `/projects` and 1.48 on home (headless Chromium).
- 2026-12-05: B.4 added schema-validated project/role-sourced results, backward-compatible empty defaults, and dashboard editing. TypeScript, 92 unit tests, focused API tests (11), dashboard e2e (9), full serial public e2e (61 passed, 3 skipped), build, and UX check passed; UX is 0 axe violations, 125.6 KB gzip, 0 long tasks. Desktop/mobile browser checks ran in headless Chromium; no physical-device testing was performed.
- 2026-12-05: RB.0 persisted the authenticated cookies once for dashboard editing tests, retaining the real sign-in and sign-out/passkey tests. Dashboard e2e passed twice consecutively (9/9 each); API suite passed 24/24 including rate-limit coverage. No production throttles changed.
- 2026-12-05: RB.0 follow-up fixed the dashboard page-order test after B.7 removed Engineering from home; it now verifies Experience moves before Work. Two dashboard e2e runs passed (9/9 each), and API tests passed 24/24 including rate-limit coverage. Production throttles remain unchanged; B.8 returned to todo while the loop resumes at B.2.
- 2026-12-05: B.2 reopened to redo its verification after RB.0 unblocked dashboard e2e; the existing implementation will be checked against SPEC §1.1 at desktop and phone sizes.
- 2026-12-05: B.2 reverified after RB.0: added positive coverage for the CV link when a resume exists, while retaining the no-resume assertion. tsc, 89 unit tests, build, UX (0 axe violations across routes and widths, 125.8 KB gzip, 0 long tasks), focused hero e2e (2 viewport runs), and full serial public e2e (71 passed, 3 skipped) pass. Hero checks cover 1440×900 and 390×844, first-result visibility, keyboard activation, overlay Escape, and reduced motion; the existing layout follows `SPEC.md` §1.1 / concept B. Headless Chromium only.
- 2026-12-05: B.8 shortened Experience/Education/Contact scene runways and removed the decorative Contact grid motion; full audit measured home at 11.8 desktop screens (14.6 before), phone 14.1 (unchanged), reduced-motion 10.4 desktop / 14.1 phone (unchanged), with 0 axe violations and 0 long tasks. tsc, 89 unit tests, build, targeted Experience e2e (desktop and phone), UX audit, and full serial e2e (73 passed, 3 skipped) pass. Headless Chromium only.
- 2026-12-05: B.9 marked done as explicitly superseded; E.4 owns the case-study cover/opening and overall layout, so the former placeholder-opening work is included there.
- 2026-12-05: RB.0 resolved the test-side auth throttling by reusing signed-in storage state; B.2 is reopened for a fresh implementation and verification.
- 2026-12-05: B.2 implemented the index hero, featured-project selection and dashboard toggle; tsc, 93 unit tests, build, UX (0 violations, 126.2 KB gzip, 0 long tasks), API (24), dashboard e2e (9), focused hero e2e (2) and full public serial e2e (63 passed, 3 skipped) pass in headless Chromium.
- 2026-12-05: B.5 added a registered results grid bound to all 10 validated values, with project overlays, role-specific experience links, and 3/2-column responsive layouts. TypeScript, 94 unit tests, build, UX (0 violations, 126.6 KB gzip, 0 long tasks), API (24), dashboard e2e (9), targeted keyboard/reduced-motion e2e (4), and full serial public e2e (67 passed, 3 skipped) pass in headless Chromium.
- 2026-12-05: B.6 replaced the hover-dependent stack wall with three responsive depth tiers, inline usage, schema validation/backward normalization, and a dashboard depth select. TypeScript, 89 unit tests, build, API (24), dashboard e2e (9), UX (0 axe violations across routes and widths, 125.7 KB gzip, 0 long tasks), and full serial public e2e (69 passed, 3 skipped) pass. Desktop/phone and reduced-motion checks ran in headless Chromium; no physical-device testing was performed.
- 2026-12-05: B.7 moved the evidence matrix off home and kept it on `/about`; mobile now shows evidence-backed links and one summary for tag-only disciplines. TypeScript, 89 unit tests, build, UX (0 axe violations across routes and widths, 125.8 KB gzip, 0 long tasks), focused engineering e2e (8/8), and full serial public e2e (71 passed, 3 skipped) pass. Home measures 14.6 desktop screens and 14.1 phone screens; browser checks used headless Chromium, with no physical-device testing.
- 2026-12-05: E.1 blocked and reverted after two dashboard e2e attempts. Exact error: `locator.fill: Target page, context or browser has been closed`; call log waited for `locator('form.form').locator('fieldset.list').filter({ has: locator('form.form').locator('legend').filter({ hasText: /^Moments$/ }) }).locator('details.list-item').first().getByLabel('When')`. Targeted unit tests passed 34/34, TypeScript passed, and API tests passed 25/25 including migration 0010; dashboard e2e remained unresolved.
- 2026-12-05: RB.0 reverified before reopening B.2: dashboard e2e passed twice consecutively (9/9 each); API passed 24/24 including rate-limit coverage. Production throttles unchanged.
- 2026-12-05: E.2 checkpoint adds schema-validated preview shadow/width tokens, the Open label default and API backfill; implementation and interaction verification remain in progress.
- 2026-12-05: B.2 closed after review against SPEC §1.1 (implemented in 5b0e76d, reverified in b056294): at 1440×900 and 390×844 the first screen shows name, role, availability, *See all projects* and SynthGraph with 230+; no rework needed. Headless Chromium.
- 2026-12-05: E.1 redone: projects carry `tiers`, `layers` and `principles` (tier components must reference real layers; layer ids unique), events carry `challenge` and `moments`; SynthGraph, ParkRabbit and Eber filled from their existing case-study text, principles left for the owner (O.3/O.4); dashboard "Architecture and principles" panel and event Moments; newly added list items open. Fix for the earlier block: the test targeted a collapsed `<details>`; it now adds the item and asserts it is visible. tsc, 91 unit, API 24, dashboard e2e 9/9 twice, build, public e2e 73 passed (3 skipped), UX 0 violations, 0 long tasks, JS 127.2 KB of 130. Project metadata and events are JSON validated by the shared schema, so no migration. Headless Chromium.
- 2026-12-05: E.2 floating preview on project rows (architecture tiers) and event rows (moments): eased toward pointer + 24 px by the shared scene engine (factor 0.16, clamped 8 px), beside the row on keyboard focus (document-anchored), never on touch, instant under reduced motion; `aria-hidden`. tsc, 91 unit, build, new preview e2e (6), public e2e 79 passed (9 skipped), UX 0 violations, 0 long tasks, JS 128.0 KB of 130. Headless Chromium.
- 2026-12-05: E.4 case study rebuilt as the standard parts: cover (label, title, outcome, role, stack, links), results from `content.results`, sticky contents index (layers nested under Architecture; phone chip bar with the parent marked), brief, architecture (tier map + layer chapters), decisions, principles, learnings, next project (declarative `onNextOpen`); empty parts and their index entries are omitted. New `labels.caseStudy` (content, upgraded for older documents). Fixed: the last parts could never become current at the end of the scroll. tsc, 92 unit, build, public e2e 79 passed, UX 0 violations, axe on the open SynthGraph/ParkRabbit/Eber case studies 0 at 1440 and 390, JS 127.0 KB. Headless Chromium.
- 2026-12-05: E.5 exploded stack (`ExplodedStack.tsx`, shared with events): tier planes fly in once (95 ms stagger), separate with the scene engine's progress, the plane of the chapter in view is active, choosing a plane brings its chapter (focus moves there; a chosen part stays current while in view, also at the end of a short page); tiers without layer chapters get a short chapter; reduced motion: flat list top first. tsc, 92 unit, build, public e2e 85 passed, UX 0 violations, axe on 3 open case studies 0 at 1440/390, 0 long tasks scrolling the SynthGraph case study, JS 127.0 KB. Headless Chromium.
- 2026-12-05: E.3 title transition: on a plain click with a fine pointer, a copy of the row title is placed over the page, fades to the overlay colour, and moves and scales into the case-study header (650 ms, emphasised ease) while the overlay fades in instead of sliding; the real heading takes over at the end. Reduced motion, touch and modified clicks open as before; an untaken copy is removed after 1.5 s. Fixed a race in the stack e2e test (16/16 repeats pass). tsc, 92 unit, build, public e2e 88 passed, UX 0 violations, JS 127.5 KB. Headless Chromium.
- 2026-12-05: E.6 event page at `/events/<slug>` (overlay over the Field log, lazily loaded): cover (kind · date · place, title, what was built, role, organiser, links), contents index, challenge, moments as an exploded stack beside their chapters, outcome with evidence label, related project (opens its case study), next event; event titles in the Field log link to it with the title transition; new `labels.event`; Vercel and nginx fall back to the app for `/events/*`; a hidden route no longer claims its URL space (empty events keep `/events` as not found). Fixed label-in-name for moment planes. tsc, 92 unit, API 24, dashboard 9, build, public e2e 94 passed, UX 0 violations, axe on event and case-study overlays 0 at 1440/390, JS 127.9 KB. Headless Chromium.
- 2026-12-05: D.1 media design written (`docs/redesign/MEDIA.md`): one `MediaRef` type (image/video, alt required, poster, captions, intrinsic size) on projects, events and moments; images resized to WebP in the browser and stored like the CV; video via signed PUT URLs straight to R2 on the owner's domain; WebCodecs compression in the dashboard; playback rules; what the owner configures for D.2.
- 2026-12-05: follow-up to E.4/E.6: API migration 0011 backfills `labels.caseStudy` and `labels.event` into stored label documents (edited values kept); without it, the first publish after this redesign would fail validation on existing dashboard content. API 25 (new migration test), dashboard e2e 9.
- 2026-12-05: D.3 images: `MediaRef` on projects, events and moments (alt required; uploaded WebP or a src); dashboard "Cover image"/"Photo" fields resize to WebP ≤ 1600 px in the browser and upload; API accepts WebP by signature (migration 0012), serves the build only images the published snapshot shows, refuses deleting images in use, and offers a signed-in file view for thumbnails; the build downloads and checks them into `public/media`; the site shows them in the hover preview, case-study and event covers, and moment photos (photo stack). tsc, 94 unit, API 26, dashboard 9, build, public e2e 96, UX 0 violations, JS 128.5 KB of 130. Headless Chromium.
- 2026-12-05: D.4 video upload: the API signs S3-compatible PUT URLs for R2 (SigV4, tested against the AWS reference signature; 10 min, content-addressed keys `video/<sha256>.mp4`, `poster/<sha256>.webp`; video ≤ 200 MB, poster ≤ 5 MB; 409 until the five R2 settings exist, all-or-none at start-up, own https domain only). The dashboard media field offers "Upload video" when storage is configured (otherwise says D.2 is needed): preset (preview ≤ 6 s 720p 1.5 Mbit/s; demo ≤ 2 min 1080p 4 Mbit/s), start time, compression in the browser with WebCodecs (H.264, VP9 fallback) into MP4 via `mp4-muxer` (dashboard bundle only), WebP poster from the first frame, progress and result size, then straight to R2. Videos are silent for now (audio for demo videos is a follow-up). Admin CSP: `connect-src` R2, `media-src blob:`, `img-src https:` for posters. New dashboard e2e records a WebM in the page, compresses it, intercepts the two PUTs (checks MP4/WebP bytes and signature) and the published `MediaRef`. tsc, 94 unit, API 29, dashboard 10. Headless Chromium; not tested against a real R2 bucket (needs D.2).
- 2026-12-05: D.5 videos on the site: `Media` renders a video as a silent loop (`muted loop playsinline preload="none"`, poster first, `controlsList="nodownload"`, no picture-in-picture, context menu blocked, optional captions track); it plays only while at least a quarter is on screen and pauses when it leaves, and never plays (nothing loads) with reduced motion or Save-Data. Hover previews play without controls; the case-study/event covers and moment chapters have controls so a looping clip can be paused (WCAG 2.2.2); moment planes show the poster only, unnamed (fixed: a plane photo's alt text was joining the plane's name). Fixture event and moment carry a clip served by the tests. Touch bottom sheet (SPEC §2.2) not built: phone rows already show everything but the media, and a sheet would make every phone tap two taps; left for the owner to decide. tsc, 94 unit, build, public e2e 100 passed, UX 0 violations / 0 long tasks, JS 128.8 KB of 130. Headless Chromium; no physical phone and no real R2 bucket.
- 2026-12-05: F.0 layout guard (`scripts/layout-guard.mjs`) in `pnpm ux:check` and `pnpm ux:sheets`. On `main` it fails on: home 11.8/14.1 screens (budget 8/9), About principles × *How I engineer* overlap (1440), SynthGraph title 8/12/17 px wider than its column (390/360/320), principle statement 4 px (320). Before sheets captured. Headless Chromium.
- 2026-12-05: F.1 removed the in-page menus; *Projects* everywhere (content, fixture, defaults, dashboard, migration 0013); phone *Menu* disclosure. tsc, 95 unit, API 30, dashboard 11, public e2e 101 (new menu test), UX 0 axe; layout guard still fails only on F.4/F.5/F.7 items. Headless Chromium.
- 2026-12-05: F.2 hero = concept B at 1440×900 and 390×844 (side-by-side with the prototype); 320 px result under outcome. tsc, 95 unit, API 31, dashboard 11, public e2e 101, home layout guard ok at 320–1440 apart from the F.5 principle statement. Headless Chromium.
- 2026-12-05: F.3 results: ruled row (1440) / ruled list (390), 6 in content order, hero numbers skipped. tsc, 95 unit, public e2e 101 (results test rewritten), home 0 axe; home 11.2 / 14.2 screens (F.4 next). Headless Chromium.
- 2026-12-05: F.4 home 6.8 desktop / 7.5 phone screens (was 11.8 / 14.1); no near-empty screen in the 1440 sheet. tsc, 95 unit, public e2e 101 (row tests moved to `/projects`). New: `/about` desktop 1 axe contrast node (section note on the grey About background) — fixed in F.5. Headless Chromium.
- 2026-12-05: F.5 About: paper background, evidence list, compact education, 320 px statement. `/about` 3.2 / 4.6 screens, layout guard ok at 320–1440, 0 axe; tsc, 94 unit, public e2e (engineering spec rewritten). Headless Chromium.
- 2026-12-05: F.6 `/projects` 1.3 / 1.8, `/experience` 1.8 / 1.3, `/contact` 1.9 / 1.8 screens; 0 axe on all three; layout guard ok. tsc, 94 unit, public e2e 101. Headless Chromium.
- 2026-12-05: F.7 cover titles fit at 320/360/390 (layout guard ok on the three case studies and, on the fixture build, both event pages); new e2e at 320/360/390. tsc, 94 unit, public e2e 103. Headless Chromium.
- 2026-12-05: F.8 copy: outcomes as in the prototypes, ParkRabbit headline 35% (500+ moves to the results row), projects intro without "shipped"; owner list in `docs/redesign/COPY_CHANGES.md` (11 dashboard edits; "Book a conversation"/Capabilities tone left to the owner). No weak result is a headline number. tsc, 94 unit.
- 2026-12-05: F.9 live snapshot (published 14:45 UTC) has no media at all → the video never reached a publish (before PR #20's fixes); dashboard CSP blocked media-domain video in *Preview drafts* — fixed with tests (unit CSP test; e2e project video in preview and cover). 95 unit, public e2e 105. Owner: re-upload, save, publish (MEDIA.md §6). Not verified against the live dashboard (no sign-in by design).
- 2026-12-05: F.10 blocked: the Cloudflare token (account token, valid to 2026-12-12) answers "not authorized for that account" for `r2OperationsAdaptiveGroups` and `httpRequestsOverviewAdaptiveGroups`, and lists no zone. Needs Account Analytics Read and Zone Analytics Read (plus Zone Read to find the zone id) for `abinashanand.de`.
- 2026-12-05: F.11 blocked: `R2_TEST_*` variables are not set in this environment.
- 2026-12-05: F.12 full suite on `claude/phase-f-fix-redo`: tsc ok, 95 unit, API 31, dashboard e2e 11 (two home-page assertions moved to the hero rows/results), public e2e 105, build, `pnpm ux:check` passes (128.5 KB JS of 130, 0 axe, 0 long tasks, layout guard clean at 320/360/390/1440 on 9 routes; home 6.1 / 6.9 screens). Before/after sheets sent to the owner. Open: F.10 and F.11 (access), owner content in `docs/redesign/COPY_CHANGES.md`. Headless Chromium only.
