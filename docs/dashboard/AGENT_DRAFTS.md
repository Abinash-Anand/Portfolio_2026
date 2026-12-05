# AI drafts: let Claude Code write drafts for your review

An AI agent (Claude Code, or any MCP client) can read your portfolio content and save **drafts** of projects, events
and site sections. It cannot publish. Nothing it writes reaches the website until you review it in the dashboard and
press *Publish*.

## What the agent can and cannot do

| Can | Cannot |
| --- | --- |
| Read published content and drafts | Publish |
| Save a draft of a project, an event or a site section | Delete anything |
| Create a new project (hidden) or a new event (draft) | Show or hide a project, change order or links |
| | Upload images or videos |
| | Mark evidence as *verified* (only you verify) |
| | Sign in, see your passkeys, or manage tokens |

Every save must name its **sources** (the files and commits, or https links, it read). You see them next to the draft;
they are never published. The dashboard's history names the agent ("agent: Claude Code laptop") for each change.

Drafts go through the same checks as the dashboard. If something does not fit (a wrong field, a missing title, a
project link to a project that does not exist), the save is refused with the field path and the agent fixes it.

## 1. Create a token

1. Dashboard → **Account** → *Agent tokens*.
2. Name it after where it is used, e.g. "Claude Code laptop". Leave *Can save drafts* on (off makes it read-only).
3. **Create token**. Copy the command shown: the token is displayed only once.

Treat the token like a password. If it leaks, press **Revoke**: the agent stops at once, drafts already saved stay.

## 2. Connect Claude Code

Run the command the dashboard showed, in a terminal:

```sh
claude mcp add --transport http portfolio https://abinashanand.de/api/mcp --header "Authorization: Bearer pat_…"
```

Check with `claude mcp list` (it should show `portfolio … ✓ Connected`). Inside Claude Code, `/mcp` lists the tools.

For a local API (the API from `apps/api` and the site's `pnpm dev`, default port 5173), use `http://localhost:5173/api/mcp` and a token
created in the local dashboard.

## 3. Ask for a draft

Open Claude Code in the project's repository (for example SynthGraph) and use the prompt the server provides:

```
/mcp__portfolio__draft_case_study synthgraph
```

Or ask in your own words, for example:

> Read this repository and draft the SynthGraph case study in my portfolio. Use the portfolio MCP tools: start with
> get_content_guide for "project", keep what is already there, name every file and commit you used as sources, and
> do not invent numbers.

The agent then: reads the guide and the current project → reads the repository → saves the whole project as a draft
with a short summary and its sources → tells you what it drafted and what it left out.

The same works for events (`save_event_draft`) and site sections such as Experience or Services
(`save_site_section_draft`).

## 4. Review and publish

1. Dashboard → **Projects** (or Events, Site content): the item shows it has unpublished changes.
2. Open it. *Preview this project* shows the draft on the real site.
3. Edit anything you want, or *Discard draft* to throw it away.
4. **Publish** when you are happy. Publishing clears the agent's notes and sources.

If you were editing the same item while the agent saved, your *Save draft* is refused with "changed since you loaded
it": copy your text, reload, and merge.

## Tools (for reference)

| Tool | Needs | Does |
| --- | --- | --- |
| `get_content_guide` | read | Rules, where each field shows on the site, and the JSON Schema for a part (`project`, `event`, or a section key) |
| `list_projects`, `get_project` | read | Projects with published content, draft, version and the last agent note |
| `save_project_draft` | drafts | `slug`, the whole `metadata`, `sources`, optional `summary` and `version` |
| `list_events`, `get_event` | read | Events, same shape |
| `save_event_draft` | drafts | `slug`, the whole `event`, `sources`, optional `summary` and `version` |
| `get_site_section` | read | One section (e.g. `experience`, `technologies`, `services`) |
| `save_site_section_draft` | drafts | `key`, the whole `content`, `sources`, optional `summary` and `version` |

Prompt: `draft_case_study` (arguments `slug`, optional `repository`).

Endpoint: `POST /api/mcp` (MCP Streamable HTTP, JSON responses, no streaming or sessions). Requests from a web page on
another site are refused; the token goes in `Authorization: Bearer`.
