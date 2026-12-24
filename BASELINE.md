# Locked baseline: 2026-12-06

The owner reviewed the live site on 2026-12-06 and accepted it: "this is the website I wanted … lock the entire thing.
This is the baseline … we will add some things but not remove whatever we have built."

| | |
| --- | --- |
| Locked commit | `edbfdf1` on `main` (merge of PR #25, the website makeover) |
| Git tag | `baseline-2026-12-06` (annotated) |
| Inventory | `baseline/2026-12-06.json`, written by `scripts/baseline.mjs` |
| Guard | `tests/baseline-lock.test.mjs`, part of `pnpm test` and of CI on every push and pull request |
| Covers | Website, dashboard, API and database schema |

## The rule

**Add on top; do not remove or replace.** New features, sections, fields, endpoints and migrations are welcome. What
the baseline has stays, and keeps looking and behaving as it does at the tag. That includes the layouts, the scroll
scenes and animations, the dashboard workflow and the published content model. Bug fixes that keep the behaviour are
fine. Anything that removes, renames or visibly changes a locked part needs the owner's explicit approval, given for
that change.

## What the guard checks

`pnpm test` fails if any of these lose an entry that the baseline has:

- **Website:**
  - Registered block types and the routes in `config/site.json`.
  - Every page in `config/pages/`, and every block type used on it.
  - Theme token names (`config/theme.json`) and the site chrome's keys (navbar, footer).
  - Block and primitive source files.
- **Content model:** every field of the content schema (`src/schema/content.ts`), which is the shape the dashboard
  edits and the API stores.
- **API:** every endpoint (method and path) in `apps/api/src`.
- **Database:** migrations `0001` to `0015` must stay byte-for-byte as they are. A schema change is always a new
  migration added after them.
- **Dashboard:** every screen and form file in `admin/`.
- **Tests:** no unit, browser, dashboard or API test file may be deleted.

The guard can't judge appearance, motion or behaviour. Those are protected by the existing checks, which must keep
passing:
- `pnpm test:e2e`, `pnpm test:e2e:dashboard` and `pnpm test:api`.
- `pnpm ux:check`: layout at 320 to 1440 px, axe, reduced motion and the JS budget.
- The before/after sheets from `pnpm ux:sheets`, compared against the tag for any visual change.

## What is not in Git

- **The production database:** its data, meaning the content you publish, lives in Neon, not in this repository. Lock
  it there:
  - Create a branch or snapshot of the production database named `baseline-2026-12-06` in the Neon console.
  - Optionally, download a content export from the dashboard (`GET /admin/export`).
- **Media in R2:** media files are never deleted by the site; keep the bucket as is.

Agents never ask for database URLs, R2 keys or dashboard sign-ins (AGENTS.md).

## Going back to the baseline

- See the locked version: `git checkout baseline-2026-12-06`.
- Compare later work: `git diff baseline-2026-12-06 -- src config`.
- To restore, open a pull request that reverts to the tag. Never force-push `main`.

## Baseline 2026-12-23

The owner approved the home page cuts from the section audit on 2026-12-23 ("Apply all cuts"). Removed from the
locked inventory: `engineering_matrix` on the home page (it stays on `/about`). Everything else in 2026-12-06 is kept;
the rest of the difference is additions. Inventory `baseline/2026-12-23.json`; tag `baseline-2026-12-23` on the merge
commit. Migration hashes in it are of the committed (LF) files.

## Baseline 2026-12-24

The owner approved the design task list (DS1–DS3) and asked for it to be built on 2026-12-24 ("implement all of those
exactly as it is"). DS2 merges Capabilities and Engineering stack into How I engineer, so home no longer places
`stack_wall`, `services_list` or `service_detail`; all three stay registered and in use on `/about` and `/contact`.
Everything else in 2026-12-23 is kept; the rest of the difference is additions. Inventory `baseline/2026-12-24.json`
(written through the script's `inventory()`, migration hashes of the committed LF files); tag `baseline-2026-12-24` on
the merge commit.

## Baseline 2026-12-24b

The owner reviewed the live site on 2026-12-24 and asked for two removals: the home Field log ("I don't think there's
no need for this section … use this section in that event section next to products, and remove it from here") and the
page links at the very bottom ("I don't think that is needed there … just remove that thing"). Removed from the
locked inventory: `events_list` and `text_link` on the home page (events now follow the products in the Work strip;
`/events` and the event pages stay) and the footer `page_links` node in `config/site.json` chrome (the block type
stays registered and in use in page headers). Everything else in 2026-12-24 is kept; the rest of the difference is
additions. Inventory `baseline/2026-12-24b.json` (migration hashes of the committed LF files); tag
`baseline-2026-12-24b` on the merge commit.

## Changing the baseline

When the owner approves removing or replacing something, or accepts a new version as the next baseline:

1. Make the change and say in `CHANGELOG.md` what was removed or replaced, and quote the owner's approval.
2. Write a new inventory: `node --experimental-strip-types scripts/baseline.mjs --write <date>`. The newest file in
   `baseline/` is the one the guard uses; older files stay as a record.
3. Tag the merged commit `baseline-<date>` and add a section to this file.

Never edit an existing `baseline/*.json` to make the guard pass.
