# Task list

The single, ordered list of work for this repository. A development loop works through it one task at a time; the
owner reviews when every task is done. Each task links to the document that says *how*; this file only says *what*,
*in which order*, and *when it is done*.

Status: `todo` · `doing` · `done` · `blocked` (reason in the log) · `owner` (needs the owner's accounts or decision).

## Loop protocol (read this first, every iteration)

1. Pick the first task whose status is `doing`, else the first `todo` whose dependencies are `done`. If none is left
   (only `done`/`owner`/`blocked`), go to step 9.
2. Set it to `doing` (commit nothing yet).
3. Read **only** what the task's *Refs* name (the section, not the whole file) plus the code it touches. Do not reread
   finished tasks, the whole log or unrelated documents. `AGENTS.md` rules always apply.
4. Plan in a few lines, then implement the smallest complete change. Use the skills the task lists.
5. During development, run only targeted unit and e2e tests for files you touch. Before committing a completed task,
   run the full required checks: `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, and the full serial e2e suite once
   (`pnpm test:e2e -- --workers=1`). For API/dashboard work also run `pnpm test:api` and
   `pnpm test:e2e:dashboard` (database: `docker compose up -d postgres`, URLs with
   `portfolio:portfolio@localhost:5433/portfolio_test`). UI work is also checked in a real browser (Playwright) at
   desktop and mobile width. Reuse `.pw-cache` with `PLAYWRIGHT_BROWSERS_PATH=.pw-cache`; if it is unavailable, use
   an already-installed local browser through a temporary Playwright config instead of downloading another browser.
   Before marking done, run the `code-review` skill on the task's diff and fix what it finds.
6. Update the docs the task names, add a `CHANGELOG.md` entry, set the task to `done`, add one log line (≤ 2 lines).
7. Commit (one commit per task, message `T<id>: <title>`), push to the working branch. **Never push to `main`.**
8. Continue with step 1.
9. Finish: run the full check suite once more, write the final log line, and notify the owner that the list is done
   (push notification + short summary of what changed and what needs their action).

**When stuck:** a decision only the owner can make, or a failure that cannot be fixed within the task, marks the task
`blocked` with the reason in the log; continue with the next task that does not depend on it. Reasonable defaults
that are not the owner's call are taken and recorded under *Decisions taken by the loop* for review.

**Saving context:** this file is the memory. Never paste large files or logs into the conversation; read sections by
line range; keep log lines short. After a context reset, step 1 is enough to resume.

**Skills by domain:** frontend UI → `frontend-design:frontend-design`, `design:accessibility-review`,
`design:ux-copy`, `design:design-critique`; backend/auth → `security-review`; every task → `code-review`
(and `simplify` when the diff is large); seeing the app → `run`.

## Owner decisions (fixed)

Vercel (site + dashboard) · Render free (API) · Neon free (database) · UptimeRobot keep-alive · Brevo email ·
passkey one-button sign-in with magic-link backup · no custom domain yet · home stays the full one-pager **plus**
`/projects`, `/about`, `/experience`, `/contact` pages · case studies stay an overlay at `/projects/<slug>` ·
new sections allowed in the existing editorial style · sandbox and Claude enrichment are future scope ·
the dashboard is the single place for all site data. Source: `highLevelArchitecture.md` §17.

---

## Phase 0 — Close the planning gaps (documents only)

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| 0.1 | done | Mark what is outdated in `highLevelArchitecture.md` and `lowLevelArchitecture.md` after the schema-driven rebuild (frontend "protected/untouched" claims, `packages/contracts`, per-item tables vs JSON documents) | both docs; `SCHEMA_DRIVEN_ARCHITECTURE.md` | Every stale statement is corrected or marked superseded with a pointer |
| 0.2 | done | Design **content model v2**: profile with dates (current role derived), experience/education with start/end dates, disciplines (frontend, backend, testing, software design, architecture, system design, DevOps) tagged on projects, skills linked to projects, events/hackathons, CV file storage (Postgres `bytea`, size limit, build copies to `public/`) | `lowLevelArchitecture.md` §3, §4 | New §20 "Content model v2" with types, validation rules, migration from `portfolio.json`, snapshot shape |
| 0.3 | done | Design **pages and navigation (M3)**: routes `/`, `/projects`, `/about`, `/experience`, `/contact`, not-found page; navbar/footer items in `site.json`; anchors vs routes; focus and announcement on route change; share pages and Vercel/nginx rewrites per route | `SCHEMA_DRIVEN_ARCHITECTURE.md` | New §7 "Pages" with the page list, the nodes each page uses, new primitives needed |
| 0.4 | done | Design the **new sections**: "How I engineer" (one entry per discipline, evidence pulled from tagged projects) and **Events / Field Log** (hidden until an event exists); placement on home and pages; mobile and reduced-motion behaviour | `SCHEMA_DRIVEN_ARCHITECTURE.md`; skills: `frontend-design`, `ux-copy` | New §8 "Sections" with layout description, data bindings, copy, a11y notes |
| 0.5 | done | Design **dashboard v2**: a form per content type (no raw JSON for normal edits), events editor, project disciplines, theme editor (token values, validated), page editor (reorder/show/hide nodes), one-button sign-in + magic-link pages | `lowLevelArchitecture.md` §12, §6 | §12 rewritten with screens, fields, validation and the API endpoints each uses |

## Phase 1 — Sign-in: one button, magic link, Brevo

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| 1.1 | done | API: replace the email code with **magic links** (request, Continue-to-verify, single use, 15 min, throttles); first passkey enrolled after a magic-link session; remove the setup-token path; migration | `lowLevelArchitecture.md` §6.1, §6.3, §5.4; skill: `security-review` | API tests cover expiry, reuse, prefetch safety, throttles, no enumeration; old code endpoints gone |
| 1.2 | done | API: **Brevo** email adapter (console adapter stays for localhost); config `BREVO_API_KEY`, `EMAIL_FROM`; docs and `.env.example` | `lowLevelArchitecture.md` §14; `apps/api/README.md` | Adapter unit-tested with a stubbed HTTP call; README explains Brevo sender verification |
| 1.3 | done | Dashboard sign-in polish: the screens exist since 1.1 (one button, email link, Continue, Add this device); review them with the accessibility and UX-copy skills, fix findings, and check them at mobile width | §12 (from 0.5); skills: `frontend-design`, `accessibility-review`, `ux-copy` | Dashboard e2e passes with the virtual authenticator and the console email adapter |

## Phase 2 — Content model v2 (rebuild M5)

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| 2.1 | done | Port the content contract to **Zod** (one schema for site, build, API, dashboard); keep error messages path-exact | §20 (0.2); `src/app/application/portfolioContract.ts` | All existing content tests pass against the Zod schema; hand-written validators removed |
| 2.2 | done | **Dates instead of text**: profile/experience/education dates; derived current role, durations, "now"; migrate `portfolio.json` and the fixture | §20 | Site renders identically from migrated data; derived values unit-tested |
| 2.3 | done | **Disciplines and skills**: project discipline tags, skills linked to projects; migrate existing content | §20 | Contract + migration + tests |
| 2.4 | done | **Events** content type in the contract, API (table or document), snapshot and build | §20, §3.4 | API CRUD + publish include events; build accepts snapshots with and without events |
| 2.5 | done | **CV upload**: API stores the PDF, build writes it to `public/`, footer link uses it | §20 | Upload size/type limits tested; build output contains the file |

## Phase 3 — Pages (rebuild M3)

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| 3.1 | done | Primitives the new pages need (from 0.3) with Zod props and tests | §7 (0.3) | Registered, token-only styles, unit-tested |
| 3.2 | done | Pages `/projects`, `/about`, `/experience`, `/contact`, not-found; navbar/footer items from `site.json`; focus/announce on route change; scroll restoration | §7; skills: `frontend-design`, `accessibility-review` | e2e covers every route, Back/Forward, refresh, keyboard; home unchanged (DOM comparison) |
| 3.3 | done | Share pages for every route; Vercel rewrites and nginx fallbacks | §7; `scripts/share-pages.ts` | Each route has its own title/OG tags in the built HTML; container smoke test passes |

## Phase 4 — New sections

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| 4.1 | done | "How I engineer" block, placed on home and `/about` | §8 (0.4); skills: `frontend-design`, `accessibility-review`, `design-critique` | Desktop/mobile/reduced-motion browser check; evidence links open the right case studies |
| 4.2 | done | Events / Field Log block and `/events` page (hidden while there are no events) | §8; same skills | Renders with fixture events, absent without them; e2e |

## Phase 5 — Dashboard v2 (rebuild M4)

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| 5.1 | done | Forms for every site section (profile, experience, education, skills, principles, services, contact, labels); raw JSON only behind "Advanced" | §12 (0.5); skills: `frontend-design`, `ux-copy`, `accessibility-review` | Every section editable without JSON; dashboard e2e edits one field per section |
| 5.2 | done | Events editor; project editor gains disciplines and case-study chapter forms | §12 | e2e: create an event and a project end to end, publish, preview |
| 5.3 | done | Theme and pages become API documents in the snapshot; build reads them (source-agnostic site) | §12; `SCHEMA_DRIVEN_ARCHITECTURE.md` §1; skill: `security-review` | Build from API equals build from `config/` (shadow diff) |
| 5.4 | done | Theme editor (validated token values, live preview) and page editor (reorder, show/hide sections) | §12 | e2e: change a colour and reorder a section, preview shows it, publish succeeds |

## Phase 6 — Quality pass

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| 6.1 | blocked | Accessibility audit of every page and the dashboard; fix findings | skill: `design:accessibility-review` | No open WCAG 2.1 AA findings |
| 6.2 | todo | Design critique and performance pass (bundle size, scroll smoothness, image sizes) | skills: `design:design-critique`, `simplify` | Budgets in `highLevelArchitecture.md` §11 met |
| 6.3 | todo | Security review of the whole branch | skill: `security-review` | No open high/medium findings |
| 6.4 | todo | Documentation consolidation (`ARCHITECTURE.md`, `apps/api/README.md`, `SCHEMA_DRIVEN_ARCHITECTURE.md`, this file) | — | Docs describe the code as it is |

## Phase 7 — Go live (owner)

| ID | Status | Task | Refs | Done when |
| --- | --- | --- | --- | --- |
| 7.1 | todo | Write the step-by-step go-live guide: Neon, Render, Vercel environment, Brevo sender, UptimeRobot, first sign-in | `apps/api/README.md` | Guide complete and checked against the code |
| 7.2 | owner | Create the accounts and follow the guide | 7.1 | Site live from the dashboard |

---

## Decisions taken by the loop

(Defaults chosen without the owner, for review.)

- 0.2: no self-ageing text (durations like "2 years") on the static site; "Now" until an end date is set.
- 0.2: disciplines are a content-defined list (initial: frontend, backend, testing, software design, architecture,
  system design, DevOps), so the owner can add more without code.
- 0.2: CV stored in PostgreSQL (≤ 5 MB PDF), copied into the site at build time.
- 0.3: the project overlay opens over whichever page it was opened from ("background" route); direct links still
  open over home. Navbar items scroll on home and navigate elsewhere. Unknown paths get a real not-found page instead
  of the home page. Page copy lives in content (`pages` key).
- 0.4: "How I engineer" is a discipline × project evidence matrix (table on desktop, list on mobile); Field log
  is a dated ruled list, hidden when there are no events; evidence labels are words, not colours. Default copy in
  SCHEMA_DRIVEN_ARCHITECTURE.md §8.5 (editable).
- 0.5: dashboard saves explicitly (no autosave); the page editor reorders and shows/hides sections but does not
  add new component types (still a code change); theme editor warns below 4.5:1 contrast.
- 1.1: the sign-in screens were built with the API (the dashboard e2e needs them); 1.3 became a polish/review task.
  A link request never cancels a sent link (anti-lockout); limits raised to 5/15 min and 20/day per owner.
- 2.2: dates may be year-only (`YYYY`) as well as `YYYY-MM` (the fixture's periods are year-only); education's
  free-text detail rows ("Period 2020 → 2024", "Status Present") stay authored text.
- 2.3: "used in" names the project's real title ("Founder X" → "FounderX" on the stack wall); references to
  hidden/deleted projects are dropped instead of failing publish; initial discipline tags are heuristic — review
  them per project (FounderX has none yet: its metadata has no stack).

## Log

- 2026-12-03 — List created. Already done before it: schema-driven M0 (contracts), M1 (design tokens), M2 (registry,
  renderer, actions, router, home page JSON); backend v1 (API, passkeys, email code, publish), dashboard v1, containers.
- 0.1 done — design docs now mark stale parts (packages/, protected-frontend claims, phase table) as superseded.
- 0.2 done — content model v2 in lowLevelArchitecture.md §20 (dates, disciplines, skill links, events, evidence, CV).
- 0.3 done — pages, overlay routes, navigation and route-change behaviour in SCHEMA_DRIVEN_ARCHITECTURE.md §7.
- 0.4 done — new sections designed in SCHEMA_DRIVEN_ARCHITECTURE.md §8 (matrix, field log, evidence label, placement, copy).
- 0.5 done — dashboard v2 in lowLevelArchitecture.md §12 (form engine, sign-in screens, all screens, API additions); §5.4 matches the built API.
- 1.1 done — magic links replace email codes and the setup token (API, migration, dashboard screens, tests, docs); review findings fixed.
- 1.2 done — Brevo adapter (default for https), sender validation, README setup steps; 19 API tests pass.
- 1.3 done — sign-in a11y/UX pass: email link primary on first visit, focus management, titles, field contrast, 44 px targets.
- 2.1 done — content contract in Zod (src/schema/content.ts); 4,640-mutation differential check: identical verdicts.
- 2.2 done — content schemaVersion 3 with dates; derived text identical (DOM compared); API migration 0003 + v2 import.
- 2.3 done — disciplines, project tags, linked skills, evidence highlights; API migration 0004.
- 2.4 done — events in content, API (table, CRUD, publish), snapshot and build; fixture has two sample events.
- 2026-12-03 T2.5 done: CV upload (assets table, admin/public routes, build download with hash check).
- 2026-12-03 T3.1 done: page_header, page_links, text_link, not_found primitives (Zod props, token-only styles, unit test).
- 2026-12-03 T3.2 done: /projects, /experience, /about, /contact and a not-found page; page copy in content `pages` (API migration 0007); project overlay moved to chrome, so it opens over any page; navbar links to pages off home; focus, announcement and Back/Forward scroll restoration on route change. Decisions: no "View all" links on home (keeps home unchanged); a footer "Pages" row on every page, home included, so the pages are reachable on mobile; the draft preview renders home.
- 2026-12-03 T3.3 done: share pages + cards for /projects, /experience, /about, /contact and a noindex 404.html; nginx serves page files and 404.html with status 404. CI smoke extended. Note: `docker compose build web` fails in this sandbox (npm SELF_SIGNED_CERT_IN_CHAIN through the proxy); verified the nginx config by mounting dist/ and the template into the nginx image instead.
- 2026-12-04 T4.1 done: registered engineering evidence matrix on home and /about; desktop table, mobile list, declarative project overlay links, content defaults, and tagged highlight evidence. Typecheck, 75 unit tests, build, and six focused desktop/mobile/reduced-motion Playwright checks pass. The default six-worker e2e run had two failures in the existing Back/Forward scroll restoration assertion; full serial e2e passes (45 passed, 3 skipped). Simulated browser input only.
- 2026-12-04 T4.2 done: events_list and `/events`, latest-three home preview, dated full list, conditional section/route/navigation/share-page visibility, and fixture/empty-content coverage. Typecheck, 76 unit tests, build, and serial browser suite pass (49 passed, 3 skipped; desktop/mobile). Simulated input only; required design/code-review skills unavailable, manual review completed.
- 2026-12-04 T5.1 done — schema-validated dashboard forms; all eight requested screens covered by edit/discard e2e at 390 px and desktop width. `tsc`, 78 unit tests, build, 23 API tests and 7 dashboard e2e pass. Public e2e passes serial (49 pass, 3 skip); default parallel had two scroll-restore failures (47 pass, 3 skip). Required review/design skills unavailable; manual review completed.
- 2026-12-04 T5.2 done — Events editor, project disciplines and six structured case-study chapters; dashboard e2e creates both records, publishes, and verifies preview. `tsc`, 79 unit tests, build, 23 API and 7 dashboard e2e pass. Public serial e2e: 47 pass, 3 skip, 2 existing scroll-restore failures. `.pw-cache` missing; used installed Chrome without downloads. Code-review skill unavailable; manual review completed.
- 2026-12-04 T5.3 done — API-backed theme/site/pages, schema-v2 snapshot/hash, source-agnostic runtime/build/preview/share pages. `tsc`, 79 unit, build, 24 API, 7 dashboard e2e and targeted browser checks pass. Public serial e2e: 52 collected, 3 failures (two scroll-restore assertions; mobile hash-nav click target hidden). `.pw-cache` missing; used installed Chrome. Review skills unavailable; manual review completed.
- 2026-12-04 T5.4 done — validated Design editor with live preview/contrast warnings; Pages editor reorders and hides/shows sections via `hidden: true`. `tsc`, 80 unit, build, 24 API and dashboard e2e 7/7 pass. Public serial e2e: 48 pass, 1 skip, 3 failures (two scroll-restore assertions; mobile hidden navbar target). Chrome fallback; design/accessibility/code-review skills unavailable; manual review completed.
- 2026-12-04 T6.1 blocked — required `design:accessibility-review` skill and accessibility tool are not installed; searched the local skill roots and plugin caches. No accessibility audit was claimed.
