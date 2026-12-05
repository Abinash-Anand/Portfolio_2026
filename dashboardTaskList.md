# Dashboard task list

Owner request (2026-12-05): make the dashboard usable for **Projects, Events and Site content**: fix what is broken,
turn the big forms into guided editors without raw JSON, then let an AI agent (Claude Code over MCP) write **drafts**
that the owner reviews and publishes. Design and Pages are out of scope. The public site's look stays as restored in
`fixTaskList.md`.

Status: `todo` · `doing` · `done` · `blocked` (reason in the log) · `owner` (needs the owner).

## Loop protocol (every iteration)

1. Pick the first `doing` task, else the first `todo` whose phase comes next in the order below.
2. Set it to `doing`. Read only the code it touches, `AGENTS.md` rules apply (schema-driven, tokens, validation,
   accessibility). Dashboard copy lives in `admin/` (it is the owner's tool, not site content).
3. Plan in a few lines, implement the smallest complete change.
4. Verify and record in the log: `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, `pnpm test:api`,
   `pnpm test:e2e:dashboard`, and `pnpm test:e2e` when shared code changes. Look at the changed screens in Playwright
   (1440×900 and 390×844), keyboard path (Tab, Enter, Escape). Add or update tests for new behaviour.
5. Review the diff (no dead code, no secrets, errors and empty states handled), update `CHANGELOG.md`, set the task to
   `done`, one log line.
6. Commit (`D<id>: <title>`), push to the working branch. **Never push to `main`.** Next task.
7. When no task is left: run everything once more, write the summary for the owner.

Order of phases: **0 → 3 → 5 → 4 → 1 → 2 → 6** (editors usable first; AI drafts then arrive in a working review
screen). Owner defaults: raw JSON is hidden under "Advanced", not removed.

## Phase 0 — Fix what is broken

| ID | Status | Task | Done when |
| --- | --- | --- | --- |
| D0.1 | done | **Video upload "Failed to dynamically import module":** a dashboard opened before a deploy asks for a code chunk that no longer exists. Catch failed lazy imports, tell the owner to reload (button), and make sure the video chunk ships with every deploy | Test: a missing chunk shows the reload message instead of a raw error; video upload e2e still passes |
| D0.2 | done | **Delete project / event:** replace the browser `prompt()` with an in-page confirmation; show why a delete is refused (results, events or tools that still point at it) and offer *Hide* instead | e2e: delete works; a referenced project shows the reason and stays |

## Phase 3 — Projects editor

| ID | Status | Task | Done when |
| --- | --- | --- | --- |
| D3.1 | done | **Tabs that follow the case-study page:** Essentials (title, outcome, role, year, kicker, category, stack, cover image/video, show on home) · Story · Architecture · Decisions · Learnings · Links & settings. Every field has a plain hint and "Shown on" | Keyboard-reachable tabs; unsaved-change guard still works; e2e saves fields from two tabs |
| D3.2 | done | **No raw JSON in projects:** "Result", "Results", "Diagrams and visuals", "Links" become structured fields; the old JSON box moves under "Advanced" | Saving each field round-trips through the API validation |
| D3.3 | done | **Completeness and preview:** a per-tab meter (e.g. "Story 2/3"); empty parts say they are left off the site; *Preview this project* opens the draft case study | Meter matches content; preview opens the project's case study with drafts |

## Phase 5 — Site content

| ID | Status | Task | Done when |
| --- | --- | --- | --- |
| D5.1 | done | **Grouped like the website:** Home hero · Experience · Stack · Engineering principles · Education · Services · Contact · Footer, each with "Shown on" | Every section form reachable from its group |
| D5.2 | done | **JSON out of the way:** the hero diagram, implementation panel and chapter labels get proper fields; "Edit as JSON" moves under "Advanced" | No JSON box visible by default |
| D5.3 | done | **Fields the site does not show** (results row, outcomes, depth tiers from the redesign) grouped under "Not shown on the current site" | Owner can tell at a glance what is visible |

## Phase 4 — Events

| ID | Status | Task | Done when |
| --- | --- | --- | --- |
| D4.1 | done | **Events editor like projects:** tabs Essentials · Story · Moments · Links & related project; hints, completeness, preview, the D0.2 delete | e2e: create, edit a moment, preview, delete |

## Phase 1 — AI drafts

| ID | Status | Task | Done when |
| --- | --- | --- | --- |
| D1.1 | done | **Agent tokens:** table `api_tokens` (name, hash, scopes, last used, revoked); *Account → Agent tokens* create (shown once), list, revoke; scopes `content:read`, `drafts:write` only | API tests: token works, revoked token fails, no session powers |
| D1.2 | done | **MCP endpoint** `POST /api/mcp`: tools `get_content_guide`, `list_projects`, `get_project`, `save_project_draft`, `list_events`, `get_event`, `save_event_draft`, `get_site_section`, `save_site_section_draft`; prompt `draft_case_study`. Same validation as the forms; drafts only; no publish, delete or upload | API tests with the MCP client: read, save a valid draft, refuse an invalid one with the field path, refuse publish |
| D1.3 | done | **Sources and honesty:** drafts carry `sources` (file, commit) stored beside the draft, never published; an agent cannot set evidence to *verified*; revisions name the agent | API tests |
| D1.4 | done | **Guide:** `docs/dashboard/AGENT_DRAFTS.md`: connect Claude Code, the prompt to use, what the agent can and cannot do | Owner can follow it |

## Phase 2 — Review

| ID | Status | Task | Done when |
| --- | --- | --- | --- |
| D2.1 | done | **Badges:** lists show "Draft by agent · 2 h ago" / "Unsaved draft" | Visible in projects, events and site content lists |
| D2.2 | done | **Review view:** per tab, published next to draft with changes marked; Accept (keep), Edit, Discard this part; sources shown | e2e: an agent draft is reviewed, one part discarded, publish shows the rest |

## Phase 6 — Polish and safety

| ID | Status | Task | Done when |
| --- | --- | --- | --- |
| D6.1 | done | **Never lose typing:** unsaved form state kept in the browser and offered back after a reload | e2e: reload restores the unsaved edit |
| D6.2 | done | **Phone use and plain errors:** dashboard usable at 390 px; every error next to its field in plain words | Screenshots at 390 px; axe 0 on dashboard screens |
| D6.3 | done | **Finish:** full suite, an end-to-end trial (agent drafts SynthGraph over MCP against the local API, review, publish), summary for the owner | Owner has the summary |

## Log

- 2026-12-05: list created from the owner's request; defaults: JSON hidden under Advanced, editors before AI drafts.
- 2026-12-05: D0.1 cause: a tab opened before a deploy (the live video chunk loads; the old one is gone). `admin/staleBuild.ts` turns a missing chunk into a reload message + button. Unit 105, dashboard e2e 12 (new stale-chunk test), build.
- 2026-12-05: D0.2 likely cause: delete had no reference check (a deleted project still named by results breaks every publish) and relied on `prompt()`. Now `ConfirmDialog` (modal, Escape cancels, focus on Cancel), 409 naming the results, *Hide instead*; events use the dialog. API 31, dashboard e2e 13.
- 2026-12-05: D3.1/D3.2 tabs (WAI-ARIA, sticky), `number` and `variant` form kinds, structured visuals/decision results/links; JSON only under Advanced. tsc, unit 105, dashboard e2e 13; screenshots of every tab at 1440 and 390.
- 2026-12-05: D3.3 `admin/completeness.ts` (pure, unit-tested) drives tab badges and "Empty, so left off the site"; preview takes `?open=/projects/<slug>` (same-site paths only). Unit 107, dashboard e2e 14, build.
- 2026-12-05: D5.1–D5.3 `siteAreas` + `shownOn` per section (checked against `config/` bindings: `content.about` is bound nowhere; `hero.visual` is the default row drawing, so it stays visible); collapsible groups for unused fields; `drawingSpec` shared with the project editor. Unit 108, dashboard e2e 14, build.
- 2026-12-05: D4.1 event fields split per tab (`eventFields` stays the union), `eventCompleteness`, shared `EmptyParts`, error → tab badge. Dashboard e2e 14 (create, badge counts, moment, preview of a never-published draft, delete), unit 108.
- 2026-12-05: D1.1–D1.4 `apps/api/src/agent/` (tokens, guard-free MCP controller with bearer tokens, drafts service, guide built from the dashboard's field specs + `z.toJSONSchema`). Tested with the official MCP SDK client (dev dependency): API 37 (6 new), dashboard e2e 15 (token create/revoke), unit 108, build.
- 2026-12-05: D2.1/D2.2 `admin/Review.tsx` (parts, readable line diff, keep/edit/discard), API `agentDraft` in lists, `agentNote` on items, `DELETE /admin/agent-notes/:entity/:key`. Found while testing: hidden projects' results blocked publishing (fixed in compose + results save; API test). API 37, dashboard e2e 16, unit 108, build.
- 2026-12-05: D6.1 `useUnsavedBackup` + `RestoreUnsaved` (localStorage, try/catch, offered once per load). The reload test exposed `/auth/status` and `/auth/me` sharing the sign-in throttle (20/min); now 120/min. Dashboard e2e 17, API 37, unit 108.
- 2026-12-05: D6.2 axe sweep (32 screen/size pairs) found only `label-content-name-mismatch` on list buttons (fixed); no overflow at 390. Rate limit surfaced raw in the UI (now plain words). Dashboard e2e 18, API 37, unit 108.
- 2026-12-05: D6.3 full suite green (tsc, unit 108, build, API 37, dashboard e2e 18, public e2e 84, ux:check 129.7 KB / 0 axe). Claude Code 2.1 `claude mcp list` → Connected against a local API with a token; trial config removed. A model-driven draft was not run (it needs the owner's Claude account); the scripted MCP draft → review → publish e2e covers the path. All tasks done.
