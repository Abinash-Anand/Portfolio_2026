# High-Level Architecture — Portfolio Full-Stack Platform

Status: **Proposed** (planning document; nothing in it is implemented yet unless marked *exists*).
Date: 2026-12-03. Companion: [`lowLevelArchitecture.md`](lowLevelArchitecture.md) (schemas, endpoints, modules, algorithms).
Governance: this plan follows `AGENTS.md`, `STABILITY_CONTRACT.md` and `CHANGE_PROTOCOL.md`. Each implementation phase still
states its own affected protected systems, regression risks and verification before code changes, and records results in
`CHANGELOG.md`.

---

## 1. Purpose

Turn the portfolio from a static site whose content is hand-edited JSON in several GitHub repositories into a full-stack
product with:

- an **editorial database** (PostgreSQL) that is the single source of truth for products, case studies, architecture
  diagrams, decision records, verification evidence, events and site copy;
- an **API** (NestJS) that owns validation, drafts, revisions, publishing and the few public runtime features;
- an **Admin Studio** (`/admin`) where the owner edits everything without touching JSON or Git;
- a **public site** that stays static, fast and available even when the backend is asleep or down.

### Goals

| # | Goal | Measured by |
| --- | --- | --- |
| G1 | Edit any public content in the browser and publish it in one action | Publish → live in ≤ 3 min (one Vercel build) |
| G2 | Visitors never depend on the backend being up | Public pages make zero API calls except the optional sandbox |
| G3 | One schema everywhere | The same contract validators run in the web app, the build, the API and the admin |
| G4 | No content regressions on cutover | Snapshot from PostgreSQL renders byte-identical to the GitHub snapshot it replaced |
| G5 | Honest claims | Every outcome, metric and verification item carries an evidence level |
| G6 | Low operating cost | Runs on free/hobby tiers; worst case a few US$ per month |

### Non-goals

- Multi-user CMS, roles, comments or collaborative editing (single owner).
- Visitor accounts, visitor analytics beyond the existing privacy-reviewed Vercel analytics, or storing visitor data.
- Server-side rendering of public pages, a runtime content API for visitors, or a headless-CMS product.
- Replacing the scroll engine, motion system or any protected frontend system (`STABILITY_CONTRACT.md`).

---

## 2. Current state (*exists*)

```
Owner edits JSON in 5 GitHub repos ──► Vercel build
                                         ├─ scripts/sync-github.ts  (GitHub API: pinned repos + each repo's portfolio.json,
                                         │                            root portfolio.json, resume.pdf; validated, fail-closed)
                                         ├─ vite build              (React 19 static bundle, data inlined)
                                         └─ scripts/share-pages.ts  (per-project HTML + OG cards)
                                       ──► static files on Vercel CDN ──► visitors
Scheduled GitHub Action: daily deploy hook (picks up repo changes)
```

Properties worth keeping: build-time data, strict contract validation, fail-closed builds (a bad source keeps the last
good deployment live), no secrets in the client bundle, offline CI, zero runtime dependencies for visitors.

Pain points the platform removes: content spread across repos and JSON files, no drafts or preview, no revision history,
one editor (a text editor), validation errors only visible in a failed build log, no home for events/hackathons.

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
  github[(GitHub<br/>repos, OAuth, CI checks)]
  anthropic[(Anthropic API<br/>optional enrichment)]
  vercel[(Vercel<br/>deploy hook)]

  visitor -->|HTTPS GET pages, assets| site
  visitor -.->|optional sandbox runs| api
  owner -->|edit, preview, publish| admin
  admin -->|/api same-origin proxy| api
  api --> db
  api -->|OAuth, evidence refresh| github
  api -.->|draft-from-notes, optional| anthropic
  api -->|publish → deploy hook| vercel
  vercel --> build
  build -->|GET published snapshot| api
  build -->|evidence: HEAD sha, CI| github
  build -->|static output| site
```

| Actor / system | Interaction | Trust |
| --- | --- | --- |
| Visitor | Reads static pages; may run the sandbox | Untrusted, anonymous |
| Owner | Signs in with GitHub, edits, previews, publishes | Trusted after OAuth + allowlist |
| GitHub | OAuth identity, repository evidence, CI check-runs | External, read-only use |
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
  pg[(PostgreSQL 16<br/>Neon or Render Postgres)]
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
| PostgreSQL | Editorial data, revisions, sessions, publish jobs | PostgreSQL 16 | Neon (recommended) or Render Postgres | Durable |
| Build pipeline | Fetch snapshot + evidence, validate, build, share pages | Existing scripts, extended | Vercel build | Ephemeral |
| `packages/contracts` | Domain types and runtime validators (moved from `src/app/domain` and `*Contract.ts`) | TypeScript, no deps | Library | — |
| `packages/engines` | Deterministic sandbox engines with parity tests | TypeScript, no deps | Library | — |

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

### 6.5 Evidence refresh

On publish and nightly: the API reads each product's repository (default-branch HEAD sha, check-runs of that sha,
archived flag) from GitHub with a read-only token and stores it as **evidence**, separate from editorial content. The
build also reads it (via the snapshot) and prints sha and date beside CI claims.

---

## 7. Data ownership and source of truth

| Data | Today (*exists*) | After cutover (Phase 6) |
| --- | --- | --- |
| Site copy (person, sections, labels, experience, education, principles, services, contact) | Root `portfolio.json` in this repo | PostgreSQL `site_sections` |
| Which products appear, and order | GitHub profile pins | PostgreSQL `products.visible`, `sort_order` |
| Product editorial + case study | Each repo's `portfolio.json` | PostgreSQL product tables |
| Repository evidence (name, description, sha, topics, CI) | GitHub API at build | GitHub API via API evidence cache (still GitHub-owned) |
| Résumé PDF | `resume.pdf` in this repo | Unchanged in Phases 5–6 (later: asset upload) |
| Events / hackathons | Does not exist | PostgreSQL `events` |
| Drafts, revisions, publish history | Git history | PostgreSQL `revisions`, `publish_jobs` |

**Migration is staged, never big-bang:**

1. Phase 5: events only come from the API; everything else still comes from GitHub. The build merges both.
2. Phase 6a: one-time import of all GitHub content into PostgreSQL; the build runs in *shadow mode* (fetches both, diffs
   the resulting normalized portfolio, fails on any difference, still deploys from GitHub).
3. Phase 6b: after a clean shadow diff, the build switches its source to the API. GitHub JSON files become read-only
   archives; the pins no longer decide visibility.
4. Rollback at any point: flip the build source back to GitHub (one environment variable) and redeploy.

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
  API. Cookies are first-party, CORS stays closed, and the OAuth callback also goes through the site domain so the
  session cookie is set there. The build calls the API host directly with its bearer token.
- **Environments:**

| Env | Site | API | Database | Content |
| --- | --- | --- | --- | --- |
| Local | `pnpm dev` (fixture mode, no Docker needed) | `docker compose up` (optional) | Compose `postgres:16` | Seeded fixture |
| CI | Offline fixture build + e2e | Unit + integration against Compose Postgres | Ephemeral | Fixtures |
| Preview | Vercel preview deployments | Shared staging API (optional) or none | Neon branch | Staging data |
| Production | Vercel production | Render production service | Neon main branch | Real |

- **Cold starts.** Free Render services sleep when idle. Admin shows "waking the API…" on first request; the build
  fetch retries with backoff for up to ~2 minutes; the sandbox falls back to local execution.

---

## 9. Security architecture

| Concern | Decision |
| --- | --- |
| Admin identity | GitHub OAuth (authorization code + PKCE + `state`), allowlist of one numeric GitHub user id. No passwords stored. |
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

Threat model summary (details in the low-level document): account takeover of the admin (mitigated by GitHub 2FA +
allowlist + short sessions), CSRF against admin writes, SSRF through the link fetcher, prompt injection inside pasted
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
| GitHub API down | None | Evidence refresh stale | Evidence keeps last value with its timestamp; build uses cached evidence |
| Anthropic API down | None | Enrichment unavailable | Deterministic draft still produced |
| Vercel deploy hook fails | None | Publish stuck | Job retried 3× with backoff, then failed with reason |

Backups: provider point-in-time recovery plus a nightly logical dump of editorial tables to a private location; every
published snapshot is also stored in `publish_jobs`, so any published state can be rebuilt without the live tables.

---

## 11. Performance and capacity budgets

| Budget | Target |
| --- | --- |
| Public initial JS | ≤ +12 KB gzip over today for all backend-related features (sandbox engines lazy-loaded) |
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
- Build logs print snapshot hash, source (`github` | `api` | `shadow`) and diff results.
- Optional error tracking can be added later behind a port, mirroring `AnalyticsPort`.

---

## 13. Privacy

- The platform stores no visitor data: sandbox runs are not persisted; rate limiting uses in-memory, short-lived IP
  counters.
- Admin audit records store the GitHub user id, never IP addresses.
- `PRIVACY.md` is extended in Phase 5 to cover the API, the admin cookie and the optional Anthropic processing.

---

## 14. Repository layout (target)

The web app stays at the repository root: moving `src/` would churn Vercel settings, CI and every import, which
`AGENTS.md` rules out.

```
/                          existing Vite app (public site) — unchanged location
  src/                     public site; imports contracts from packages/contracts
  admin/                   Admin Studio (second Vite entry; own bundle)
  scripts/                 sync (GitHub/API/shadow), share pages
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

Phases 1a–2c are done (routes, four chapters, share pages, e2e suite). Remaining:

| Phase | Scope | Backend? | Exit criteria |
| --- | --- | --- | --- |
| 3 | Exploded architecture schematic; `node.layer` field | No | Layout tests, keyboard/reduced-motion e2e |
| 4 | Engines package, Try It Live (local), CI evidence at build time | No | Parity tests vs. source projects |
| **5a** | Workspaces + `packages/contracts` extraction (no behaviour change) | Foundation | All existing tests green, bundle unchanged |
| **5b** | API skeleton: NestJS, PostgreSQL, migrations, health, Docker Compose, CI integration tests | Yes | `docker compose up` → healthy; CI green |
| **5c** | Auth: GitHub OAuth, sessions, CSRF, allowlist; Admin Studio shell | Yes | Security tests; only the owner can sign in |
| **5d** | Events: schema, admin editor, notes → draft pipeline, publish + deploy hook, build reads events from API, public Field Log | Yes | First real event published end to end |
| **6a** | Admin for products, chapters, diagrams, decisions, verification, site sections; import from GitHub; shadow builds | Yes | Shadow diff empty for 7 consecutive builds |
| **6b** | Cutover: build source = API; pins no longer decide visibility | Yes | Production live from PostgreSQL; rollback rehearsed |
| **6c** | Sandbox via API (rate-limited) with local fallback | Yes | Same results both paths |

Every phase: own branch, green CI, docs + `CHANGELOG.md`, browser pass, and a short protected-system impact statement
before code.

---

## 16. Impact on protected frontend systems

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
| D3 | API host | **Open** | Render web service (Docker) | Fly.io, Railway, a VPS |
| D4 | Database host | **Open** | Neon (branching for previews, PITR) | Render Postgres, Supabase |
| D5 | Admin sign-in | **Open** | GitHub OAuth, single numeric-id allowlist | Password + passkey |
| D6 | Cutover: PostgreSQL replaces GitHub pins for visibility/order | **Open** | Yes, in Phase 6b after shadow builds | Keep pins as the visibility source |
| D7 | Claude enrichment of rough notes | **Open** | Included behind a flag, off by default | Deterministic only |
| D8 | Admin hosted on the same Vercel project at `/admin` | Proposed | Yes | Separate subdomain/project |
| D9 | Same-origin `/api` proxy through Vercel | Proposed | Yes | Public API domain with CORS |
| D10 | Contracts stay hand-written validators (no Zod in the shared package) | Proposed | Yes — matches existing code | Zod everywhere |

---

## 18. Risks

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Free API tier sleeps during a build | High | Publish delayed | Build retries ~2 min; manual redeploy; paid tier is a one-line change |
| Snapshot from DB drifts from the GitHub era output | Medium | Visible content changes | Shadow builds with strict diff before cutover |
| Contracts extraction breaks imports | Medium | Build/test failures | Phase 5a is a pure move with compatibility re-exports; no behaviour change |
| Admin account compromise | Low | Defacement | GitHub 2FA, allowlist, short sessions, revisions + one-click rollback publish |
| Scope growth (multi-user, CMS features) | Medium | Delay | Non-goals above; single-owner model |
| LLM extraction invents facts | Medium | Wrong claims | Drafts only, provenance per field, owner review, evidence levels |

---

## 19. Open questions for the owner

1. D3/D4: confirm Render + Neon, or name the host you already use.
2. D5: GitHub sign-in limited to your account?
3. D6: should PostgreSQL decide which products appear (instead of GitHub pins)?
4. D7: enable Claude enrichment (needs an Anthropic API key on the API host; roughly US$0.03 per note)?
5. Custom domain for the site (affects cookies, `SITE_URL`, OAuth callback URL)?
