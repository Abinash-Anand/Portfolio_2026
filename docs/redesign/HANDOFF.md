# Redesign handoff: start here

> **2026-12-05: Phase F (fix and redo) is the active work.** Start with `docs/redesign/NEXT_SESSION.md`.

You are continuing the recruiter-focused redesign of Abinash Anand's portfolio. Planning, design and prototypes are
finished and approved by the owner. Your job is to build it, one task at a time, from `redesignTaskList.md`.

## 1. Read in this order

1. `AGENTS.md` (repository root): the non-negotiable rules. Short; read all of it.
2. `redesignTaskList.md`: the loop protocol (follow it exactly), owner decisions, and the tasks.
3. `docs/redesign/SPEC.md`: what to build, with measurements. Read only the section a task cites.
4. The prototype a task cites: open the HTML file in a browser (Chromium via Playwright is fine). Use its Desktop /
   Phone 390 / Reduce motion buttons. The prototypes are the visual and motion reference, not code to copy.
5. `docs/redesign/AUDIT_FINDINGS.md` when a task cites a finding ID (H1–L3) or the copy table.

Architecture background, only when a task touches that layer: `SCHEMA_DRIVEN_ARCHITECTURE.md` (blocks, registry,
actions, tokens), `MOTION_SYSTEM.md` (scroll scene engine), `lowLevelArchitecture.md` §20 (content model v2), §12
(dashboard), `apps/api/README.md` (API).

## 2. The product in one paragraph

A React 19 + Vite + TypeScript site rendered from JSON: pages in `config/pages/*.json`, navigation in
`config/site.json`, design tokens in `config/theme.json`, content in `portfolio.json` (or, in production, from the
dashboard API when `PORTFOLIO_SOURCE=api`). Every visible piece is a registered block (`src/blocks/`,
`src/registry/`) with a Zod props schema; interactions are declarative actions; motion goes through one scroll scene
engine (`src/engine/`, `useParallaxEngine.ts`). A NestJS API (`apps/api/`) with PostgreSQL stores drafts and
published content; the owner edits everything in the dashboard (`admin/`). Identity: editorial, monochrome, Inter,
hairline rules, large uppercase project names, generous space.

## 3. Setup

```bash
corepack enable && corepack prepare pnpm@10.34.3 --activate   # the lockfile is written by pnpm 10.34.3
pnpm install --frozen-lockfile                                # Node 22
pnpm exec playwright install chromium                         # if no browser is installed
docker compose up -d postgres                                 # only for API and dashboard tests
```

Without Docker, point the tests at any PostgreSQL 16: `TEST_DATABASE_URL` (API tests) and `E2E_DATABASE_URL`
(dashboard e2e), e.g. `postgres://portfolio:portfolio@localhost:5433/portfolio_test`. The tests empty that database.

Checks (the loop protocol says when):

| Command | What |
| --- | --- |
| `pnpm exec tsc --noEmit` | Types |
| `pnpm test` | Unit and contract tests |
| `pnpm build` | Content build + Vite build + share pages |
| `pnpm test:e2e` | Public site e2e (fixture content) |
| `pnpm test:api`, `pnpm test:e2e:dashboard` | API and dashboard (need PostgreSQL) |
| `pnpm ux:check` | After `pnpm build`: JS budget, axe (WCAG 2.1 AA) on every page at 1440 and 390 px, page length with and without reduced motion, long tasks while scrolling; layout guard (overflow and overlap at 320/360/390/1440, case-study pages included; home ≤ 8 / 9 screens). Details in `test-results/ux-check.json` |
| `pnpm ux:sheets <label>` | After `pnpm build`: screen-by-screen screenshots of every page at 1440×900 and 390×844; `test-results/sheets/index.html` shows all labels side by side |

## 4. Baseline (2026-12-04, before any redesign task)

`pnpm ux:check` on the real content, headless Chromium:

| Page | Desktop screens (reduced motion) | Phone screens | axe nodes desktop / phone | Long tasks |
| --- | --- | --- | --- | --- |
| `/` | 17.2 (11.2) | 15.2 | 9 / 6 | 0 |
| `/projects` | 3.5 (2.0) | 2.4 | 3 / 4 | 0 |
| `/about` | 6.2 (4.9) | 8.4 | 21 / 18 | 0 |
| `/experience` | 3.9 (1.3) | 1.6 | 0 / 0 | 0 |
| `/contact` | 2.8 (2.5) | 2.6 | 0 / 0 | 0 |
| `/events` | 1.0 | 1.0 | 0 / 0 | 0 |

Initial public JS: 125.3 KB gzip of 130 KB. All axe nodes are `color-contrast` (for example inactive principle tabs
`#9c9c97`/`#787872` on `#e9e9e3`); task A.0 fixes them, after which `pnpm ux:check` must stay at 0. The budget has
only 4.7 KB left: Phase E motion must be small, lazy-loaded with the case study, or both.

## 5. Rules that are easy to miss

- **Branch:** work on your own branch created from the branch that contains this file; never push to `main`. The
  owner merges through pull requests. One commit per task (`R<id>: <title>`).
- **No invented content.** Prototypes contain samples and stand-ins (event moments, two sample events, stand-in clips
  and photos, drafted principles, stack tiers). Never ship them. Missing content means the part is left out; owner
  content tasks are listed as O.1–O.6.
- **Both content sources.** A new content field goes into the Zod schema, `portfolio.json`, the API (migration and
  document handling), the dashboard form and the shadow-build parity check, in the same task.
- **Tokens only.** No colour, size, spacing, radius, shadow or duration literals in components or CSS outside the
  token layer. Add tokens to `config/theme.json` when needed.
- **Motion:** transforms and opacity only, through the shared engine, one rAF-throttled loop; every effect has a
  reduced-motion version where all content is visible and nothing moves. No scroll hijacking.
- **Accessibility:** keyboard reachable, visible focus, 4.5 : 1 text contrast (including faded states), 44 px touch
  targets, nothing essential only on hover.
- **Honest reporting:** headless Chromium is not a physical device. Say "measured in headless Chromium"; the owner does
  the device hand checks listed in `AUDIT_FINDINGS.md`.
- **Secrets:** never commit any (`apps/api/.env` is ignored). Owner-only steps (Cloudflare, Vercel, Render settings)
  are `owner` tasks: describe what is needed, do not attempt them.

## 6. Order of work

Phase A (fixes, copy) → Phase B (home page: hero, outcome rows, results, stack, matrix, motion budget) → Phase E
(project and event pages: content model, floating preview, title transition, contents index, exploded stack, event
page) → Phase D (images and video; D.2 needs the owner's Cloudflare setup first). Phase C is design work and is done.
Dependencies are stated per task; when a task is blocked on the owner, continue with the next one.
