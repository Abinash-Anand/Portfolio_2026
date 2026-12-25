# High-Level Architecture — Portfolio Full-Stack Platform

Status: **Proposed** (planning document; nothing in it is implemented yet unless marked *exists*).
Date: 2026-12-03 (revised the same day: GitHub removed as a data source; dashboard sign-in by email + passkey;
owner's hosting and sign-in decisions recorded in §17 "Owner decisions, round 2"). Companion: [`lowLevelArchitecture.md`](lowLevelArchitecture.md) (schemas, endpoints, modules, algorithms).
> **Updated after the schema-driven rebuild (2026-12-03).** The website is now rendered from JSON (theme, pages,
> routes) through a component registry: `SCHEMA_DRIVEN_ARCHITECTURE.md`. "Protected systems" now means the guarantees
> in `STABILITY_CONTRACT.md` (architecture rules, visual identity, quality bars), not frozen section components. The
> ordered work plan is `taskList.md`; the phase table in §15 is historical.

Governance: this plan follows `AGENTS.md`, `STABILITY_CONTRACT.md` and `CHANGE_PROTOCOL.md`. Each implementation phase still
states its own affected protected systems, regression risks and verification before code changes, and records results in
`CHANGELOG.md`.

---

## 1. Purpose

Turn the portfolio from a static site whose content is a hand-edited JSON file in this repository into a full-stack
product with:

- an **editorial database** (PostgreSQL) that is the single source of truth for products, case studies, architecture
  diagrams, decision records, verification evidence, events and site copy;
- an **API** (NestJS) that owns validation, drafts, revisions, publishing and the few public runtime features;
- a private **dashboard** (Admin Studio, `/admin`) that only the owner can open, where projects and all other content
  are created and edited without touching JSON or Git;
- a **public site** that stays static, fast and available even when the backend is asleep or down.

### Goals

| # | Goal | Measured by |
| --- | --- | --- |
| G1 | Edit any public content in the browser and publish it in one action | Publish → live in ≤ 3 min (one Vercel build) |
| G2 | Visitors never depend on the backend being up | Public pages make zero API calls except the optional sandbox |
| G3 | One schema everywhere | The same contract validators run in the web app, the build, the API and the admin |
| G4 | No content regressions on cutover | Snapshot from PostgreSQL renders identically to the repository content it replaces |
| G5 | Honest claims | Every outcome, metric and verification item carries an evidence level |
| G6 | Low operating cost | Runs on free/hobby tiers; worst case a few US$ per month |

### Non-goals

- Multi-user CMS, roles, comments or collaborative editing (single owner).
- Visitor accounts, visitor analytics beyond the existing privacy-reviewed Vercel analytics, or storing visitor data.
- Server-side rendering of public pages, a runtime content API for visitors, or a headless-CMS product.
- Replacing the shared scroll-scene engine or changing the visual identity (`STABILITY_CONTRACT.md`). (Restructuring
  the frontend into schema-driven components was approved separately and is done.)
- GitHub as a source of content, identity or evidence. The owner's decision (2026-12-03): no data is pulled from GitHub;
  a project may still *link* to its repository like any other URL.

---

## 2. Current state (*exists*)

```
Owner edits portfolio.json in this repo ──► Vercel build (no token, no network)
                                              ├─ scripts/build-content.ts (validate; reject fixture/placeholder content;
                                              │                             write src/app/generated/portfolio.json)
                                              ├─ vite build                (React 19 static bundle, data inlined)
                                              └─ scripts/share-pages.ts    (per-project HTML + OG cards)
                                            ──► static files on Vercel CDN ──► visitors
```

GitHub was removed as a data source on 2026-12-03: projects that used to be read from pinned repositories were copied
once into this repository's `portfolio.json`, which is the interim source until the dashboard replaces it.

Properties worth keeping: build-time data, strict contract validation, fail-closed builds (a bad source keeps the last
good deployment live), no secrets in the client bundle, CI runs the real production build, zero runtime dependencies
for visitors.

Pain points the platform removes: content edited as raw JSON in a code repository, no drafts or preview, no revision
history beyond Git, validation errors only visible in a failed build log, no home for events/hackathons.

---

## 3. Architectural principles

1. **Static public, dynamic editorial.** PostgreSQL is where content is *edited*; the public site is *built* from a
   validated, published snapshot. The API is in the editing path and the build path, never in the visitor's critical path.
2. **Fail closed, never stale-by-accident.** Any invalid snapshot fails the build; Vercel keeps serving the previous
   deployment. There is no silent fallback to old data.
3. **One contract.** Domain types and runtime validators live in one package used by every runtime. The API does not
   invent DTO shapes that the site cannot render.
4. **Drafts are private, published is public.** Only published content ever reaches the snapshot endpoint.
5. **Evidence over adjectives.** Claims carry `verified | author_reported | prototype`; the site renders the label.
6. **Extend, do not replace.** The existing normalizer, store, routes, overlay and share pages consume the new snapshot
   unchanged; the backend produces the shape the frontend already understands.
7. **Least privilege.** One allowlisted admin identity; build reads with a read-only token; secrets only in server
   environments.
8. **Boring, documented technology.** TypeScript end to end, NestJS + TypeORM (already used in SynthGraph), PostgreSQL 16,
   Docker Compose for local parity.

---

## 4. System context

```mermaid
flowchart LR
  visitor([Visitor / recruiter])
  owner([Owner])
  subgraph platform [Portfolio platform]
    site[Public site<br/>static, Vercel CDN]
    admin[Admin Studio<br/>/admin, Vercel]
    api[Portfolio API<br/>NestJS]
    db[(PostgreSQL)]
    build[Vercel build pipeline]
  end
  mail[(Brevo<br/>sign-in links)]
  anthropic[(Anthropic API<br/>optional enrichment)]
  vercel[(Vercel<br/>deploy hook)]

  visitor -->|HTTPS GET pages, assets| site
  visitor -.->|optional sandbox runs| api
  owner -->|edit, preview, publish| admin
  admin -->|/api same-origin proxy| api
  api --> db
  api -->|one-time sign-in links| mail
  api -.->|draft-from-notes, optional| anthropic
  api -->|publish → deploy hook| vercel
  vercel --> build
  build -->|GET published snapshot| api
  build -->|static output| site
```

| Actor / system | Interaction | Trust |
| --- | --- | --- |
| Visitor | Reads static pages; may run the sandbox | Untrusted, anonymous |
| Owner | Signs in with a passkey (email magic link as backup), creates and edits projects, previews, publishes | Trusted after passkey/email verification for the single allowlisted email |
| Email provider (Brevo) | Delivers one-time sign-in links to the owner's address | External processor (owner's email only) |
| UptimeRobot | Calls `GET /api/health` every 5 minutes so the free API host does not sleep; alerts the owner if it is down | External monitor, sees only the health response |
| Vercel | Hosts static site and admin; builds on deploy hook; proxies `/api` | Platform |
| Anthropic API | Optional structured extraction from rough notes | External processor, opt-in |
| Postgres host | Managed database | Platform |

---

## 5. Containers

```mermaid
flowchart TB
  subgraph vercelProj [Vercel project]
    pub[Public site bundle<br/>React 19 + Vite]
    adm[Admin Studio bundle<br/>React 19 + Vite, separate entry]
    proxy["/api/* rewrite → API origin"]
  end
  subgraph apiHost [API host — Render web service, Docker]
    nest[NestJS app<br/>modules: auth, content, products, events,<br/>publish, sandbox, evidence, health]
  end
  pg[(PostgreSQL 16<br/>Neon free tier)]
  pkgC[[packages/contracts<br/>types + validators]]
  pkgE[[packages/engines<br/>lineage, reliability]]

  adm --> proxy --> nest --> pg
  pub -.sandbox.-> proxy
  pkgC -. imported by .-> pub & adm & nest
  pkgE -. imported by .-> pub & nest
```

| Container | Responsibility | Technology | Runs on | State |
| --- | --- | --- | --- | --- |
| Public site | Render the portfolio; routes, overlay, share pages | React 19, Vite 8, existing code | Vercel CDN (static) | None |
| Admin Studio | Authenticated editor, preview, publish UI | React 19, Vite entry `admin/` | Vercel (static, `noindex`) | Browser only |
| Portfolio API | Auth, validation, drafts, revisions, snapshot, publish, events pipeline, sandbox | NestJS 11, TypeORM 0.3, Node 22 | Render web service (Docker) | Stateless |
| PostgreSQL | Editorial data, revisions, sessions, publish jobs | PostgreSQL 16 | Neon free tier | Durable |
| Build pipeline | Fetch snapshot + evidence, validate, build, share pages | Existing scripts, extended | Vercel build | Ephemeral |
| `packages/contracts` | Domain types and runtime validators (moved from `src/app/domain` and `*Contract.ts`) | TypeScript, no deps | Library | — |
| `packages/engines` | Deterministic sandbox engines with parity tests | TypeScript, no deps | Library | — |

*Superseded:* `packages/contracts` was not created. The API imports the site's contracts directly from
`src/app/application`, and the schema-driven rebuild keeps all Zod schemas in `src/schema/` (content contract moves
there in task 2.1). `packages/engines` belongs to the sandbox, which is future scope.

Why a separate API host rather than Vercel Functions: NestJS is a long-lived process with a connection pool, background
jobs (evidence refresh, publish tracking) and a module structure the owner wants to demonstrate; Vercel Functions would
fragment it into per-route cold starts with per-invocation database connections. The public site does not need the API
to be warm, so a sleeping free-tier host is acceptable.

---

## 6. Key flows

### 6.1 Visitor reads the site (unchanged in kind)

`GET /` or `/projects/<slug>` → static HTML + JS from the Vercel CDN → data is already inlined in the bundle → no API call.
Availability equals Vercel CDN availability.

### 6.2 Owner edits and publishes

```mermaid
sequenceDiagram
  actor O as Owner
  participant A as Admin Studio
  participant API as Portfolio API
  participant DB as PostgreSQL
  participant V as Vercel
  participant B as Build
  O->>A: edit fields (autosave)
  A->>API: PUT draft (CSRF + session)
  API->>API: validate with contracts
  API->>DB: write draft + revision
  O->>A: Preview
  A->>API: GET /admin/preview/snapshot
  A-->>O: renders the real public App with the draft snapshot
  O->>A: Publish
  A->>API: POST /admin/publish
  API->>DB: assemble full snapshot from drafts, validate whole document, freeze as published (hash)
  API->>V: POST deploy hook
  V->>B: build
  B->>API: GET /public/snapshot (build token)
  B->>B: validate again, build, share pages
  B-->>V: deployment ready
  API-->>A: publish job status
```

Publishing is **whole-snapshot atomic**: either every edited entity is published together under one snapshot hash or
nothing is. A partially valid set of drafts cannot reach the site.

### 6.3 Rough notes → event entry

Owner pastes notes and links → API runs a deterministic pass (dates, link classification, guarded title fetch) →
optional Claude structured extraction → a **draft** with per-field provenance → owner reviews and confirms → published on
the next publish. Nothing from this pipeline is ever published automatically.

### 6.4 Sandbox run (from Phase 4/6)

Visitor picks a preset or parameters → browser calls `POST /api/sandbox/runs` with a short timeout → if it fails or
times out, the identical engine runs in the browser and the UI says "ran locally". Results are deterministic, so both
paths produce the same output. Nothing is stored.

### 6.5 Evidence

Evidence is entered by the owner, not fetched: each verification item (tests, CI, benchmark, deployment, manual) has a
label, an optional source link and an evidence level. Nothing is read from GitHub or any other external system.

---

## 7. Data ownership and source of truth

| Data | Today (*exists*) | After cutover (Phase 6b) |
| --- | --- | --- |
| Site copy (person, sections, labels, experience, education, principles, services, contact) | `portfolio.json` in this repo | PostgreSQL `site_sections` |
| Projects (editorial, case studies, diagrams, decisions), which appear and in what order | `portfolio.json` `projects[]`, `metadata.order` | PostgreSQL product tables, `products.visible`, `sort_order` |
| Verification evidence | Prose inside case studies | PostgreSQL `verification_items`, owner-entered |
| Résumé PDF | None published (`resume: null`) | Later: asset upload in the dashboard |
| Events / hackathons | Does not exist | PostgreSQL `events` |
| Drafts, revisions, publish history | Git history | PostgreSQL `revisions`, `publish_jobs` |

**Migration is staged, never big-bang:**

1. Phase 5: events come from the API; everything else still comes from `portfolio.json`. The build merges both.
2. Phase 6a: one-time import of `portfolio.json` into PostgreSQL through the API's import endpoint; the build runs in
   *shadow mode* (reads both, diffs the normalized portfolio, fails on any difference, still deploys from the file).
3. Phase 6b: after a clean shadow diff, the build switches its source to the API and `portfolio.json` becomes a frozen
   archive (kept as the rollback source and as fixture-quality seed data).
4. Rollback at any point: set the build source back to `repository` (one environment variable) and redeploy; the
   dashboard can export its current content back into `portfolio.json` shape first.

---

## 8. Deployment topology and environments

```
                    ┌────────────────────── Vercel project ──────────────────────┐
Browser ── HTTPS ──►│ /            static public site (CDN)                       │
                    │ /projects/*  static per-project pages (CDN)                 │
                    │ /admin/*     static Admin Studio (CDN, noindex)             │
                    │ /api/*       rewrite (proxy) ───────────────────────────────┼──► Render: portfolio-api (Docker)
                    └─────────────────────────────────────────────────────────────┘         │ TLS, pooled
                                                                                            ▼
                                                                              Neon PostgreSQL (primary + PITR)
```

- **Same origin for the browser.** Admin and sandbox call `/api/...` on the site's own domain; Vercel proxies to the
  API. Cookies are first-party, CORS stays closed, and passkeys are bound to the site's own domain (the WebAuthn
  relying party). The build calls the API host directly with its bearer token.
- **Environments:**

| Env | Site | API | Database | Content |
| --- | --- | --- | --- | --- |
| Local | `pnpm dev` (fixture mode, no Docker needed) | `docker compose up` (optional) | Compose `postgres:16` | Seeded fixture |
| CI | Production build (no secrets) + e2e on fixture | Unit + integration against Compose Postgres | Ephemeral | Fixtures |
| Preview | Vercel preview deployments | Shared staging API (optional) or none | Neon branch | Staging data |
| Production | Vercel production | Render production service | Neon main branch | Real |

- **Cold starts.** Free Render services sleep after about 15 idle minutes. UptimeRobot (free) calls
  `GET /api/health` every 5 minutes to keep the API awake, and emails the owner if it stops answering. One always-on
  free service uses about 744 of Render's 750 free instance-hours a month, so the API must stay the only free service
  on that account. Without the monitor nothing breaks: the admin shows "waking the API…" on first request and the
  build fetch retries for up to ~2 minutes. (Vercel's free cron runs at most once a day, so it cannot do this job.)
- **The public site never sleeps.** It is static files on Vercel's CDN; keep-alive only concerns the dashboard and
  publishing.
- **No custom domain yet.** The site runs on its `*.vercel.app` address. Passkeys are bound to that domain: after a
  later move to a custom domain, sign in once with a magic link and enrol a new passkey.

---

## 9. Security architecture

| Concern | Decision |
| --- | --- |
| Admin identity | One allowlisted owner email. `/admin` shows a single **Sign in** button: the browser asks for Touch ID / Face ID / Windows Hello and the owner is in (**passkey**, WebAuthn, user verification required, bound to the site domain). Backup on a new device: **Email me a sign-in link** (magic link: single use, hashed, 15-minute expiry, opens a "Continue" page that signs in on click so mail scanners that prefetch links cannot use it). First passkey: sign in once by magic link, then the dashboard enrols the device's passkey. No passwords, no registration form. |
| Sessions | Opaque random token in an `HttpOnly; Secure; SameSite=Lax; __Host-` cookie; only its SHA-256 hash stored; 12 h idle / 7 d absolute expiry; rotation on sign-in; server-side revocation. |
| CSRF | Double-submit token (`__Host-csrf` cookie + `X-CSRF-Token` header) on every state-changing admin request, plus `Origin` check. |
| Transport | HTTPS everywhere; HSTS on the site. The API host is publicly reachable, but nothing is reachable without credentials except health and the sandbox: admin routes need the session cookie, which exists only on the site's domain (set through the proxy), and the snapshot needs the build token. |
| Build access | Read-only bearer token for `GET /public/snapshot` scoped to published data, stored only in Vercel build env. |
| Input | Every write validated by the shared contracts before persistence; request size limits; no HTML stored or rendered unescaped. |
| Outbound fetch (link titles) | Host allowlist, HTTPS only, private/link-local IPs blocked after DNS resolution, 3 s timeout, 256 KB cap, no redirects off-allowlist. |
| Abuse | Rate limits per IP on sign-in, sandbox and admin writes; sandbox inputs bounded; no persistence of visitor input. |
| Secrets | Render and Vercel environment variables only; never `VITE_`-prefixed; the existing secret scan extended to the admin bundle. |
| LLM data | Only the owner's own notes are sent, only when enrichment is enabled; outputs re-validated; never auto-published. |
| Headers | `helmet` defaults on the API; CSP on the admin (no inline scripts, `connect-src 'self'`). |

Threat model summary (details in the low-level document): account takeover of the admin (mitigated by phishing-resistant
passkeys, a single allowlisted email, rate-limited single-use magic links, short sessions and new-sign-in notifications by email), CSRF against admin writes, SSRF through the link fetcher, prompt injection inside pasted
notes (mitigated: model output is data, schema-validated, reviewed before publish, no tools), snapshot tampering
(build re-validates and checks the hash), and denial of wallet through the sandbox or enrichment (rate limits,
enrichment admin-only).

---

## 10. Reliability and failure modes

| Failure | Visitor impact | Owner impact | Behaviour |
| --- | --- | --- | --- |
| API down / asleep | None (static site) | Admin unavailable or slow first request | Admin shows status; sandbox runs locally |
| Database down | None | Admin read/write fails | API health reports `db: down`; no partial writes (transactions) |
| Build cannot reach API | None | Publish does not go live | Build fails; previous deployment stays; publish job marked failed |
| Snapshot invalid | None | Publish rejected before deploy hook | Validation runs at publish and again in the build |
| Email provider down | None | Magic-link sign-in unavailable | Passkey sign-in unaffected; sending retried, then reported |
| Anthropic API down | None | Enrichment unavailable | Deterministic draft still produced |
| Vercel deploy hook fails | None | Publish stuck | Job retried 3× with backoff, then failed with reason |

Backups: provider point-in-time recovery plus a nightly logical dump of editorial tables to a private location; every
published snapshot is also stored in `publish_jobs`, so any published state can be rebuilt without the live tables.

---

## 11. Performance and capacity budgets

| Budget | Target |
| --- | --- |
| Public initial JS | ≤ 131 KB gzip (raised by the owner on 2026-12-25 from 130 KB for the case-study fields, measured 130.1 KB; earlier: 127.8 KB on 2026-12-04; was 86.6 KB before the schema-driven rebuild). Raised by the owner on 2026-12-04 from "+12 KB": runtime validation (Zod + schemas) is the difference. Later options: `zod/mini` (≈ −18 KB), skip the build-validated content schema in the browser (≈ −8 KB). Sandbox engines stay lazy-loaded. |
| Public API calls on load | 0 |
| Admin first load | ≤ 250 KB gzip (separate bundle, never loaded by visitors) |
| API p95 (warm) | Admin reads ≤ 150 ms, writes ≤ 300 ms, snapshot ≤ 500 ms |
| Publish → live | ≤ 3 min (dominated by the Vercel build) |
| Data volume | Hundreds of rows; snapshot ≤ 1 MB; no scaling concerns at this size |

---

## 12. Observability

- Structured JSON logs (pino) with request id, route, status, latency; no personal data, no request bodies.
- `GET /api/health` (liveness) and `/api/health/ready` (DB reachable, migrations current).
- Publish jobs record every state transition with timestamps and error text, visible in the admin.
- Build logs print snapshot hash, source (`repository` | `api` | `shadow`) and diff results.
- Optional error tracking can be added later behind a port, mirroring `AnalyticsPort`.

---

## 13. Privacy

- The platform stores no visitor data: sandbox runs are not persisted; rate limiting uses in-memory, short-lived IP
  counters.
- Admin audit records store the admin user id, never IP addresses. The only personal data stored is the owner's own
  email and passkey public keys.
- `PRIVACY.md` is extended in Phase 5 to cover the API, the admin cookie and the optional Anthropic processing.

---

## 14. Repository layout (target)

*Superseded in part:* there is no `packages/` directory; the site also has `config/` (theme, site, pages),
`src/schema/`, `src/engine/`, `src/registry/`, `src/blocks/`, `src/chrome/`, `src/primitives/`. See `AGENTS.md` →
Project map.

The web app stays at the repository root: moving `src/` would churn Vercel settings, CI and every import, which
`AGENTS.md` rules out.

```
/                          existing Vite app (public site) — unchanged location
  src/                     public site; imports contracts from packages/contracts
  admin/                   Admin Studio (second Vite entry; own bundle)
  scripts/                 content (repository/API/shadow), share pages
  e2e/                     Playwright suites (public + admin)
apps/
  api/                     NestJS service, migrations, Dockerfile
packages/
  contracts/               domain types + validators (moved, re-exported for compatibility)
  engines/                 sandbox engines + parity vectors
docker-compose.yml         postgres:16 + api for local development
pnpm-workspace.yaml
```

---

## 15. Phasing

*Historical.* Phases 5a–6b were delivered as backend v1 in a different shape (no `packages/contracts`, JSON documents
instead of per-item tables, events not yet built). The current order of work is `taskList.md`.

Phases 1a–2c are done (routes, four chapters, share pages, e2e suite), and GitHub was removed as a data source.
Remaining:

| Phase | Scope | Backend? | Exit criteria |
| --- | --- | --- | --- |
| 3 | Exploded architecture schematic; `node.layer` field | No | Layout tests, keyboard/reduced-motion e2e |
| 4 | Engines package, Try It Live (local), owner-entered verification items | No | Parity tests vs. source projects |
| **5a** | Workspaces + `packages/contracts` extraction (no behaviour change) | Foundation | All existing tests green, bundle unchanged |
| **5b** | API skeleton: NestJS, PostgreSQL, migrations, health, Docker Compose, CI integration tests | Yes | `docker compose up` → healthy; CI green |
| **5c** | Auth: passkeys + email-code backup, sessions, CSRF, single-email allowlist; dashboard shell | Yes | Security tests; only the owner can sign in |
| **5d** | Events: schema, admin editor, notes → draft pipeline, publish + deploy hook, build reads events from API, public Field Log | Yes | First real event published end to end |
| **6a** | Dashboard for creating/editing products, chapters, diagrams, decisions, verification, site sections; import of `portfolio.json`; shadow builds | Yes | Shadow diff empty for 7 consecutive builds |
| **6b** | Cutover: build source = API; projects created in the dashboard appear after publish | Yes | Production live from PostgreSQL; rollback rehearsed |
| **6c** | Sandbox via API (rate-limited) with local fallback | Yes | Same results both paths |

Every phase: own branch, green CI, docs + `CHANGELOG.md`, browser pass, and a short protected-system impact statement
before code.

---

## 16. Impact on protected frontend systems

*Superseded* by the schema-driven rebuild: new UI is added as registered components used from JSON, and every change
is checked against `STABILITY_CONTRACT.md`. The table below is kept for history.

| Protected system | Impact | When |
| --- | --- | --- |
| Data contracts / normalizer | Moved into a package; new optional fields (`layer`, `verification`, `sandbox`, `status`, `evidenceLevel`, events) | 5a, 3–6 |
| Section order | New Field Log section after Experience, hidden until an event is published | 5d |
| Build/deploy | New data source modes (`api`, `shadow`); new env vars; `/admin` and `/api` rewrites | 5–6 |
| Overlay, routes, motion engine, scroll, Hero, Stack, About, Services, Contact | **Untouched** | — |
| Analytics | Untouched; admin never loads analytics | — |

---

## 17. Decisions

| # | Decision | Status | Default assumed in this plan | Alternatives |
| --- | --- | --- | --- | --- |
| D1 | Public site stays static; API not in visitor path | Accepted (blueprint) | — | SSR (rejected: cold starts, cost) |
| D2 | NestJS + TypeORM + PostgreSQL 16 | Accepted (blueprint) | — | Prisma, Drizzle |
| D3 | API host | **Accepted** (owner) | Render free web service (Docker), kept awake by UptimeRobot | Fly.io, Railway, a VPS |
| D4 | Database host | **Accepted** (owner) | Neon free tier | Render Postgres (free tier expires; paid ~US$7/month), Supabase |
| D5 | Dashboard sign-in | **Accepted** (owner, 2026-12-03, refined) | One-button passkey sign-in; email **magic link** as backup and for enrolling the first passkey | Password + 2FA; GitHub OAuth (rejected: no GitHub); 6-digit email code (built in v1, to be replaced) |
| D6 | No GitHub data source; PostgreSQL decides which projects appear and their order | **Accepted** (owner, 2026-12-03) | Interim: `portfolio.json` in this repo | — |
| D11 | Publishing reaches the site by rebuild (~2–3 min), not a runtime API | **Accepted** (owner, 2026-12-03) | — | Runtime fetch (rejected: visitors would depend on the API) |
| D12 | Email provider for sign-in links | **Accepted** (owner) | Brevo (free tier) | Resend (used by v1), Postmark, SES |
| D13 | Keep-alive for the API | **Accepted** (owner) | UptimeRobot pings `/api/health` every 5 min | Vercel cron (free tier: once a day only), GitHub Actions schedule |
| D14 | Domain | **Accepted** (owner): none yet | `*.vercel.app` | Custom domain later (re-enrol passkeys after the move) |
| D15 | Site rendering | **Accepted** (owner, schema-driven rebuild) | Pages, theme and routes are JSON (`SCHEMA_DRIVEN_ARCHITECTURE.md`), validated with Zod | Hand-composed components (retired) |
| D7 | Claude enrichment of rough notes | **Open** | Included behind a flag, off by default | Deterministic only |
| D8 | Admin hosted on the same Vercel project at `/admin` | Proposed | Yes | Separate subdomain/project |
| D9 | Same-origin `/api` proxy through Vercel | Proposed | Yes | Public API domain with CORS |
| D10 | Validation library | **Superseded by D15** | Zod for the site bundle now; the content contract moves to Zod in rebuild M5 | Hand-written validators (current content contract) |

---

### Owner decisions, round 2 (2026-12-03)

- **Hosting:** Vercel (site + dashboard), Render free (API), Neon free (database). No paid services.
- **Keep-alive:** UptimeRobot, every 5 minutes, on `/api/health`.
- **Sign-in:** open `/admin` → one **Sign in** button → fingerprint/face → in. Backup and first-time setup by email
  magic link. Email through **Brevo**, only to the owner's address.
- **No domain yet.**
- **Dashboard scope:** everything the site shows is edited there: profile, experience, education, projects (case
  studies), events/hackathons, skills, contact, CV. The website is purely the presentation of that data; nothing
  that changes over time lives in code. Facts that age (current role, durations) are stored as dates and derived.
- **Purpose of the site:** show the full range of software engineering (frontend, backend, testing, software
  design, architecture, system design) through evidence from real projects.
- **Future scope:** the sandbox ("try it live") and Claude enrichment of notes.

**Implementation status:** magic links, the one-button sign-in page and first-passkey-after-link (task 1.1) and the
Brevo email adapter (task 1.2) are built.

## 18. Risks

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Free API tier sleeps during a build | Low with UptimeRobot | Publish delayed | Keep-alive monitor; build retries ~2 min; manual redeploy; paid tier is a one-line change |
| Sign-in emails land in spam (no own domain, so the sender cannot be fully authenticated) | Medium | Backup sign-in slower | Passkey is the everyday path; check spam once and mark the sender safe; a custom domain fixes it |
| Free tiers change their limits | Medium | Hosting disruption | Everything is standard Docker + PostgreSQL; moving host is configuration, not code |
| Snapshot from DB drifts from the repository content | Medium | Visible content changes | Shadow builds with strict diff before cutover |
| Contracts extraction breaks imports | Medium | Build/test failures | Phase 5a is a pure move with compatibility re-exports; no behaviour change |
| Admin account compromise | Low | Defacement | Passkeys, single allowlisted email, sign-in notifications, short sessions, revisions + one-click rollback publish |
| Losing every passkey | Low | Locked out | Magic-link sign-in, then add a new passkey; database access as last resort |
| Scope growth (multi-user, CMS features) | Medium | Delay | Non-goals above; single-owner model |
| LLM extraction invents facts | Medium | Wrong claims | Drafts only, provenance per field, owner review, evidence levels |

---

## 19. Open questions for the owner

1. D7: Claude enrichment of event notes (future scope; needs an Anthropic API key, roughly US$0.03 per note).
2. Which email address may sign in (set as `ADMIN_EMAIL` on Render; not stored in the repository).
