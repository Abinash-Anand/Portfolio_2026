# Redesign task list

The ordered list of work for the recruiter-focused redesign (started 2026-12-04). `taskList.md` is the finished
schema-driven rebuild and stays as its record. This file says *what*, *in which order* and *when it is done*; the audit
and the concepts say *why*.

Status: `todo` · `doing` · `done` · `blocked` (reason in the log) · `owner` (needs the owner's content, accounts or
decision).

Inputs: the UX audit (`docs/redesign/portfolio-ux-audit.html`, findings H1–H5, M1–M7, L1–L3) and the concepts
(`docs/redesign/portfolio-concepts.html`), both sent to the owner on 2026-12-04. Findings are referenced by their IDs below.

## Loop protocol (read this first, every iteration)

1. Pick the first task whose status is `doing`, else the first `todo` whose dependencies are `done`. If none is left
   (only `done`/`owner`/`blocked`), go to step 9.
2. Set it to `doing` (commit nothing yet).
3. Read **only** what the task's *Refs* name plus the code it touches. `AGENTS.md` rules always apply: schema-driven,
   tokens only, declarative actions, validate everything, keep the editorial monochrome look.
4. Plan in a few lines (affected layers and risks), then implement the smallest complete change.
5. Verify: `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, `pnpm test:e2e`; for API/dashboard work also
   `pnpm test:api` and `pnpm test:e2e:dashboard`. Then the **three redesign checks**, each recorded in the log line:
   - **Accessibility:** axe on the changed pages (0 violations), keyboard path through the change, focus visible,
     contrast of any new text ≥ 4.5 : 1.
   - **Reduced motion:** the change with `prefers-reduced-motion: reduce` shows all content, no movement.
   - **Performance:** public JS ≤ 130 KB gzip (`highLevelArchitecture.md` §11); home page length and long tasks
     measured with the audit script, no regression unless the task is meant to change them.
   UI work is checked in a real browser (Playwright) at 1440 and 390 wide. Run the `code-review` skill on the diff.
6. Update the docs the task names, add a `CHANGELOG.md` entry, set the task to `done`, add one log line (≤ 2 lines).
7. Commit (one commit per task, message `R<id>: <title>`), push to the working branch. **Never push to `main`.**
8. Continue with step 1.
9. Finish: run the full suite once more, write the final log line, and tell the owner what changed and what needs
   their action.

**Content changes go to both sources.** `config/content.json`/`portfolio.json` is the repository source; once
`PORTFOLIO_SOURCE=api`, the dashboard's published documents are. A new content field needs: the Zod schema, the
repository file, the API document/migration, a dashboard form field, and the shadow-build parity check.

**When stuck:** an owner decision or content marks the task `owner`/`blocked` with the reason in the log; continue with
the next task that does not depend on it. Defaults that are not the owner's call go under *Decisions taken by the loop*.

**Skills:** UI → `frontend-design:frontend-design`, `design:accessibility-review`, `design:ux-copy`,
`design:design-critique`; charts, numbers, diagrams → `dataviz`; seeing the app → `run`; every task → `code-review`.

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

## Phase A — Fixes and copy (no new design)

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| A.1 | todo | **H5 bug:** the `/projects` page heading sits under the navbar. The `.projects` overlap (`margin-top:-18svh`) is meant for home only | `src/index.css` `.projects`; `config/pages/projects.json` | Heading fully visible at 1440 and 390 on `/projects`; home unchanged; e2e asserts the heading is below the navbar |
| A.2 | todo | **Copy pass** from the audit's copy table: headings, intros, buttons, contact, footer; one word per idea (no repeated "shipped"); no instructions like "Scroll to explore"/"Hover…" (L1); consistent section numbering or none (L2); education years "2020–2024" (M7) | audit copy table; `config/content.json`; skill: `ux-copy` | Every row of the copy table is applied or recorded as declined; dashboard published copy updated through the same fields |
| A.3 | todo | **Readability (M2, M3):** scroll-linked fades end at full opacity once a heading is in view; metrics and highlights use a readable size and the ink colour (tokens, not raw values) | `useParallaxEngine.ts`; `config/theme.json`; `MOTION_SYSTEM.md` | No visible text below full opacity when its section is in view; metric text ≥ 14 px and ≥ 4.5 : 1 |
| A.4 | todo | **Incomplete projects (H3):** a project without a summary is not listed on the site; the dashboard marks it "Incomplete: not shown on the site" | `ProjectList.tsx`; `admin/Projects.tsx`; content schema | FounderX does not appear until it has a summary; the dashboard says why |

## Phase B — Build the chosen concepts

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| B.1 | todo | **Content: outcome and headline result per project.** Optional `outcome` (one sentence) and `result` (`{ value, label }`, e.g. "230+", "automated tests gated by CI/CD") on projects; dashboard fields; initial values from today's highlights | `src/schema/content.ts` `ProjectMetadataSchema`; `admin/forms/content.ts`; API migration | Schema, repo content, API and dashboard carry both fields; shadow build passes |
| B.2 | todo | **Index hero (concept B)** as a hero variant: statement, one-line facts, availability, *See projects* and *Download CV* (shown only when a CV is uploaded), small portrait, the featured projects with outcome and result | `src/blocks/Hero.tsx`; `config/pages/home.json`; concept B | First screen at 1440×900 and 390×844 shows name, role, availability, an action and at least the first project with its result |
| B.3 | todo | **Outcome rows (concept A)** for home and `/projects`; remove the sticky stacking of project rows | `src/blocks/ProjectList.tsx`; `index.css`; concept A | Outcome, role, stack, result visible without hover; projects section ≤ 1.5 screens on desktop for 3 projects |
| B.4 | todo | **Content: results list.** A `results` list in the site document: `{ value, label, source }` where source names a project or role; dashboard form | content schema; `admin/` | Results validated (source must exist); editable in the dashboard |
| B.5 | todo | **Numbers first (concept B)** block on home after the hero: each result large, with label and source linking to the case study or role | new block + registry; `config/pages/home.json`; skill: `dataviz` | Block registered with a Zod props schema; numbers readable on mobile (2 columns); links work by keyboard |
| B.6 | todo | **Stack by depth (concept C)** replaces the stack wall: each tool gets a `depth` (daily, shipped with, familiar); where it was used shown inline | `StackWall.tsx`; content schema; dashboard | No hover needed to see usage; 3 tiers; dashboard sets depth |
| B.7 | todo | **Evidence matrix on `/about`:** fed by highlights tagged with discipline and evidence; disciplines without evidence collapse into one line instead of repeated "evidence to come" (H4) | `EngineeringMatrix.tsx`; `config/pages/about.json`, `home.json` | Mobile shows no repeated placeholder; home no longer shows the matrix |
| B.8 | todo | **Motion budget (M1):** shorten scroll scenes (experience, education, contact) so home is ≤ 12 screens on desktop; parallax kept where it helps reading, removed where it only adds length | `useParallaxEngine.ts`; `MOTION_SYSTEM.md`; audit motion script | Page length measured before/after; no long task > 50 ms while scrolling in the profile; reduced motion unchanged |
| B.9 | todo | **Case study opening (M5):** replace the grey placeholder visual and the 44 px text wall with a short summary, role, result and stack, then the story | `src/blocks/CaseStudy.tsx` | First screen of a case study shows what it is, my role and the result. (Superseded by Phase C's layout if the owner picks one that covers it) |

## Phase C — Design first: micro-interactions and case studies by layer

Each task produces clickable prototypes with real content (desktop + phone), 2–3 directions and a recommendation, then
stops for the owner's choice. Build tasks are added after the choice.

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| C.1 | done | **Hover previews** for project rows and events: on hover or keyboard focus a preview of the image or muted, looping video appears (directions e.g. cursor-following card, row expands in place, side panel); touch behaviour (tap to preview, second tap opens); reduced-motion and data-saver behaviour | concept file format; skill: `frontend-design` | Prototype sent; owner picks a direction |
| C.2 | done | **Case study by layer:** frontend, backend, data, testing, deployment … readable by click or scroll (directions e.g. tabs, sticky layer index with scroll, clickable architecture diagram that opens the layer) | SynthGraph case study content; skill: `dataviz` | Prototype sent; owner picks a direction |
| C.3 | done | **Project section: standard parts and presentation.** Prototype `docs/redesign/project-concepts.html` sent 2026-12-04: the 10 standard parts plus three directions (A long read with layer index, B explorer with floating preview and tabs, C exploded 3D stack). Owner chose a combination (see Owner decisions) | — | Owner's choice recorded |
| C.4 | done | Add the build tasks for the chosen directions (Phase E) | owner's choices | Tasks added with refs and done-when |

## Phase E — Build the combined project and event pages

The prototype `docs/redesign/combined-concepts.html` is the reference for look, motion and phone behaviour. Every
part is a registered block with a Zod props schema, fed from content; motion uses the shared engine and motion tokens.

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| E.1 | todo | **Content model for the standard parts:** per project `tiers` (name, components, connection label), `layers` (name, title, what, stack, points, code), `principles` (statement, where applied, evidence), `learnings`; per event `challenge`, `moments` (when, title, text, media ref); migration from today's `caseStudyContent`; dashboard forms | content schema; `admin/forms/content.ts`; API migration | Schema, repository content, API, dashboard and shadow build carry the new fields; SynthGraph filled from today's case study |
| E.2 | todo | **Floating preview** for project and event rows: follows the pointer with easing, beside the row on keyboard focus, bottom sheet on touch; nothing essential only on hover | prototype; `ProjectList.tsx`, `EventsList.tsx` | Works by mouse, keyboard and touch; reduced motion shows it without movement |
| E.3 | todo | **Title transition on open** (row title → page header) with a plain fade fallback | prototype; case-study overlay | No layout jump; focus moves to the page; Escape and Close return focus to the row |
| E.4 | todo | **Case-study layout:** cover, results, sticky contents index (chip bar on phones) following the scroll, standard parts in order, empty parts left out | prototype; `CaseStudy.tsx` | All 10 parts render from content; index works by keyboard; every part linkable |
| E.5 | todo | **Exploded stack block:** planes fly in once, separate on scroll, light up with the chapter in view, clicking a plane brings its chapter; flat list with reduced motion; no long tasks while scrolling | prototype; `useParallaxEngine.ts`; skill: `dataviz` | Same block used for project layers and event moments |
| E.6 | todo | **Event page:** same layout with Overview, Moments (photo/clip stack), Outcome, Related project | prototype; `EventsList.tsx`; D.3–D.5 for real media | Opens from the Field log; related project opens its case study |

## Phase D — Images and videos

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| D.1 | todo | **Design the media model:** `media` on projects and events (`image` or `video`, alt text required, poster and captions for video, dimensions); R2 bucket layout, signed upload URLs issued by the API, public delivery from the custom domain with caching; in-browser compression pipeline for the dashboard (encoder choice, size targets, trim UI, memory limits); performance rules (lazy load, responsive sizes, poster first, no autoplay with reduced motion or data saver) | `lowLevelArchitecture.md` §20; `highLevelArchitecture.md` §11; owner decisions above | Design written, including what the owner must set up in Cloudflare |
| D.2 | owner | **Cloudflare setup:** domain added to Cloudflare, R2 enabled, bucket created, custom domain connected to the bucket, API token for uploads (stored only in Render) | D.1; O.6 | Bucket reachable at the custom domain |
| D.3 | todo | **Images:** upload in the dashboard, validation (type, size, alt text), resized web formats at build, rendered in events and projects | D.1, D.2 | Upload → publish → image on the site; e2e covers it |
| D.4 | todo | **Video compression in the dashboard:** pick a file, trim, compress in the browser, show the result size, then upload to R2 | D.1, D.2 | A 4K phone clip becomes a preview of about 1–2 MB; the API never receives the original |
| D.5 | todo | **Videos on the site:** poster, captions, played in hover previews and case studies, never autoplay with reduced motion or data saver; no download button | D.4; C.1 | Video plays muted in preview; reduced motion shows the poster |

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

## Log

- 2026-12-04: list created from the audit and the owner's choices (B / A / B + C) plus the hover-preview, layered case
  study and media requests.
- 2026-12-04: owner chose the combined direction for projects and events; prototype `combined-concepts.html` sent; Phase E planned.
- 2026-12-04: project section prototype (standard parts + 3 directions, animated) sent; covers most of C.1 (hover) and C.2 (layers) for projects.
- 2026-12-04: owner chose Cloudflare R2 on their own domain for video, compression in the dashboard (Phase D updated).
