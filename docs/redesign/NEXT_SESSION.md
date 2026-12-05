# Next session: Phase F (fix and redo)

> **Status 2026-12-05:** F.0–F.9 and F.12 are done on branch `claude/phase-f-fix-redo`. F.10 waits for a Cloudflare
> token with Account Analytics Read + Zone Analytics Read (+ Zone Read) on `abinashanand.de`; F.11 waits for the
> `R2_TEST_*` variables. The owner's dashboard edits are listed in `docs/redesign/COPY_CHANGES.md`.

Read this, then `docs/redesign/HANDOFF.md`, then Phase F in `redesignTaskList.md`. `AGENTS.md` rules always apply.

## Where things stand (2026-12-05)

- Live: site `https://abinashanand.de` (Vercel, builds from the dashboard's published snapshot, `PORTFOLIO_SOURCE=api`);
  dashboard `https://abinashanand.de/admin`; API on Render (`portfolio-2026-5sez.onrender.com`, PostgreSQL on Neon);
  videos in Cloudflare R2 bucket `portfolio-media`, served from `https://media.abinashanand.de`.
- `main` has the whole redesign (phases A, B, E, D) plus PR #18 and #20 (build accepts older snapshots; dashboard
  keeps unsaved edits; video frame-duration fix). Phases A–B were built by another agent and do not match the
  prototypes; Phase F lists what to redo.
- Open problems from the owner: the uploaded video does not show on the live site (F.9); ~3.2k 404s on the media
  domain (F.10).

## Access: ask for it at the start, with your tools (the owner approves cards)

| Need | How | Use |
| --- | --- | --- |
| Hosts `abinashanand.de`, `media.abinashanand.de`, `portfolio-2026-5sez.onrender.com`, `dd3bde5ad3d203bb6cf7c0fd980017f9.r2.cloudflarestorage.com` | add to this environment's allowed hosts (approval card) | read the live site, media and API health; upload to the test bucket |
| Cloudflare API token, **read-only** (Account Analytics Read, Zone Analytics Read for `abinashanand.de`) | secure credential card for host `api.cloudflare.com` (Authorization: Bearer); never pasted in chat | R2 metrics and HTTP traffic for F.10 |
| Test bucket `portfolio-media-test` with its own token (Object Read & Write on that bucket only) | the owner adds environment variables `R2_TEST_BUCKET`, `R2_TEST_ACCOUNT_ID`, `R2_TEST_ACCESS_KEY_ID`, `R2_TEST_SECRET_ACCESS_KEY` in the environment settings; a session started after that sees them | F.11 real uploads |

Never ask for: production R2 keys, Cloudflare/Render/Vercel admin tokens, the production database URL, a sign-in to the
live dashboard. Test the dashboard against the local stack (`docker compose up -d postgres`, `pnpm test:e2e:dashboard`).
If the owner pastes a secret in chat by mistake, tell them to roll it.

## How to work

- Branch: the session's working branch; one commit per task (`RF.<n>: <title>`); push after each; **never push to
  `main`**. Open a PR only when the owner asks.
- Loop protocol in `redesignTaskList.md` applies. Keep going task after task without waiting for the owner, except for
  their decisions or access.
- "Matches the prototype" means: open the prototype page in Playwright at the same size, screenshot both, and compare
  side by side. Measure overflow and overlap with scripts; do not judge from memory.
- Report to the owner in plain words: what changed (with before/after screenshot sheets), what you verified, what you
  could not verify (headless browser, no physical phone).

## First message for the new session

```
Read docs/redesign/NEXT_SESSION.md, then work through Phase F in redesignTaskList.md task by task, following the loop
protocol, until it is done. Ask me for the access listed there with your tools at the start. Never push to main.
```
