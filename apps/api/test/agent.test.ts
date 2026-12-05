import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { PublishService } from "../src/publish/publish.service.ts";
import { Browser, signedIn, startTestApp, type SentEmail, type TestApp } from "./helpers.ts";

// AI drafts (dashboardTaskList.md D1.1–D1.3), driven with the official MCP client the way Claude Code connects.

let repoRoot = fileURLToPath(new URL(".", import.meta.url));
while (!existsSync(resolve(repoRoot, "pnpm-workspace.yaml"))) repoRoot = resolve(repoRoot, "..");
const realDocument = JSON.parse(readFileSync(resolve(repoRoot, "portfolio.json"), "utf8"));

let server: TestApp & { sent: SentEmail[] };
let owner: Browser;
let token: string;
let client: Client;

async function connect(secret: string): Promise<Client> {
  const mcp = new Client({ name: "agent-test", version: "1.0.0" });
  await mcp.connect(new StreamableHTTPClientTransport(new URL(`${server.url}/mcp`), { requestInit: { headers: { authorization: `Bearer ${secret}` } } }));
  return mcp;
}
type ToolResult = { isError?: boolean; content: { type: string; text: string }[] };
const call = async (mcp: Client, name: string, args: Record<string, unknown>) => (await mcp.callTool({ name, arguments: args })) as ToolResult;
const json = (result: ToolResult) => JSON.parse(result.content[0]!.text);

before(async () => {
  server = await startTestApp({ VERCEL_DEPLOY_HOOK_URL: "https://deploy-hook.test/hook" }, { throttle: false });
  server.app.get(PublishService).request = (async () => new Response(null, { status: 200 })) as typeof fetch;
  owner = await signedIn(server);
  assert.equal((await owner.request("POST", "/admin/import", realDocument)).status, 200);
  assert.equal((await owner.request("POST", "/admin/publish")).status, 200);
});
after(async () => { await client?.close(); await server.close(); });

test("the owner creates an agent token, sees it once, and it has no session powers (D1.1)", async () => {
  assert.equal((await new Browser(server.url).request("POST", "/admin/agent-tokens", { name: "x" })).status, 401, "only a signed-in owner creates tokens");
  assert.equal((await owner.request("POST", "/admin/agent-tokens", { name: "" })).status, 400);
  assert.equal((await owner.request("POST", "/admin/agent-tokens", { name: "x", scopes: ["publish"] })).status, 400, "only content:read and drafts:write exist");
  const created = await owner.request("POST", "/admin/agent-tokens", { name: "Claude Code laptop" });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  token = created.body.token;
  assert.match(token, /^pat_[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(created.body.scopes, ["content:read", "drafts:write"]);
  const listed = await owner.request("GET", "/admin/agent-tokens");
  assert.equal(listed.body.length, 1);
  assert.equal(listed.body[0].name, "Claude Code laptop");
  assert.ok(!JSON.stringify(listed.body).includes(token), "the secret is shown only once");

  const agent = new Browser(server.url);
  const bearer = { authorization: `Bearer ${token}` };
  assert.equal((await agent.request("GET", "/admin/overview", undefined, bearer)).status, 401, "a token is not a session");
  assert.equal((await agent.request("POST", "/admin/publish", undefined, bearer)).status, 401);
  assert.equal((await agent.request("GET", "/admin/agent-tokens", undefined, bearer)).status, 401, "a token cannot manage tokens");
  assert.equal((await agent.request("POST", "/mcp", { jsonrpc: "2.0", id: 1, method: "ping" })).status, 401, "MCP needs a token");
  assert.equal((await agent.request("POST", "/mcp", { jsonrpc: "2.0", id: 1, method: "ping" }, { ...bearer, origin: "https://evil.example" })).status, 403, "no browser page from another site");
  const ping = await agent.request("POST", "/mcp", { jsonrpc: "2.0", id: 7, method: "ping" }, bearer);
  assert.equal(ping.status, 200);
  assert.deepEqual(ping.body, { jsonrpc: "2.0", id: 7, result: {} });
});

test("an MCP client lists the tools and the case-study prompt; there is no publish tool (D1.2)", async () => {
  client = await connect(token);
  const tools = (await client.listTools()).tools.map((tool) => tool.name).sort();
  assert.deepEqual(tools, ["get_content_guide", "get_event", "get_project", "get_site_section", "list_events", "list_projects", "save_event_draft", "save_project_draft", "save_site_section_draft"]);
  const prompts = await client.listPrompts();
  assert.deepEqual(prompts.prompts.map((prompt) => prompt.name), ["draft_case_study"]);
  const prompt = await client.getPrompt({ name: "draft_case_study", arguments: { slug: "synthgraph" } });
  assert.match((prompt.messages[0]!.content as { text: string }).text, /save_project_draft/);
  await assert.rejects(client.callTool({ name: "publish", arguments: {} }), /unknown tool publish/);
  const guide = json(await call(client, "get_content_guide", { part: "project" }));
  assert.match(guide.rules, /Never mark evidence as "verified"/);
  assert.match(guide.fields, /caseStudyContent\.problem: Problem — Shown on: the case study/);
  assert.equal(guide.schema.type, "object");
  assert.ok(json(await call(client, "get_content_guide", { part: "experience" })).schema);
});

test("an agent reads a project and saves a valid draft; sources stay beside it and the revision names the agent (D1.2, D1.3)", async () => {
  const projects = json(await call(client, "list_projects", {}));
  assert.ok(projects.some((project: { slug: string }) => project.slug === "synthgraph"));
  const project = json(await call(client, "get_project", { slug: "synthgraph" }));
  assert.equal(project.draft, null);
  const metadata = { ...project.published, summary: "Drafted by the agent from the README." };
  const saved = await call(client, "save_project_draft", { slug: "synthgraph", metadata, version: project.version, summary: "Tightened the summary.", sources: [{ file: "README.md", commit: "a1b2c3d" }] });
  assert.equal(saved.isError, undefined, saved.content[0]!.text);
  const detail = await owner.request("GET", "/admin/projects/synthgraph");
  assert.equal(detail.body.draft.summary, "Drafted by the agent from the README.");
  assert.equal(detail.body.published.summary, project.published.summary, "nothing published");
  const again = json(await call(client, "get_project", { slug: "synthgraph" }));
  assert.equal(again.draftNote.agent, "Claude Code laptop");
  assert.deepEqual(again.draftNote.sources, [{ file: "README.md", commit: "a1b2c3d" }]);
  const revisions = await owner.request("GET", "/admin/revisions?entity=project&key=synthgraph");
  assert.equal(revisions.body[0].actor_label, "agent: Claude Code laptop");

  const stale = await call(client, "save_project_draft", { slug: "synthgraph", metadata, version: project.version, sources: [{ file: "README.md" }] });
  assert.equal(stale.isError, true);
  assert.match(stale.content[0]!.text, /changed since you loaded it/);
});

test("invalid drafts are refused with the field path: schema errors, verified evidence, missing sources (D1.2, D1.3)", async () => {
  const project = json(await call(client, "get_project", { slug: "synthgraph" }));
  const base = { slug: "synthgraph", version: project.version, sources: [{ file: "README.md" }] };
  const invalid = await call(client, "save_project_draft", { ...base, metadata: { ...project.draft, year: 2026 } });
  assert.equal(invalid.isError, true);
  assert.match(invalid.content[0]!.text, /year/);
  const verified = await call(client, "save_project_draft", { ...base, metadata: { ...project.draft, highlights: [...(project.draft.highlights ?? []), { text: "Used by 10,000 teams", evidence: "verified" }] } });
  assert.equal(verified.isError, true);
  assert.match(verified.content[0]!.text, /metadata\.highlights\.\d+\.evidence: an agent cannot mark evidence as verified/);
  const unsourced = await call(client, "save_project_draft", { slug: "synthgraph", version: project.version, metadata: project.draft, sources: [] });
  assert.match(unsourced.content[0]!.text, /sources: name at least one source/);
  const badSource = await call(client, "save_project_draft", { slug: "synthgraph", version: project.version, metadata: project.draft, sources: [{ note: "trust me" }] });
  assert.match(badSource.content[0]!.text, /sources\.0: needs a file, a commit or a url/);
  assert.equal((await owner.request("GET", "/admin/projects/synthgraph")).body.version, project.version, "nothing was saved");
});

test("an agent drafts a new hidden project, an event and a site section", async () => {
  const created = json(await call(client, "save_project_draft", { slug: "agent-tool", metadata: { title: "Agent Tool", summary: "A CLI." }, sources: [{ url: "https://example.com/agent-tool" }] }));
  assert.equal(created.created, true);
  assert.equal(created.visible, false, "a new project starts hidden");
  const event = { slug: "agent-hack", kind: "hackathon", title: "Agent Hack", start: "2026-03-01", links: [], outcome: { text: "Finalist", evidence: "author_reported" } };
  const savedEvent = await call(client, "save_event_draft", { slug: "agent-hack", event, sources: [{ file: "notes/hack.md" }] });
  assert.equal(savedEvent.isError, undefined, savedEvent.content[0]!.text);
  const verifiedEvent = await call(client, "save_event_draft", { slug: "agent-hack", event: { ...event, outcome: { text: "Winner", evidence: "verified" } }, sources: [{ file: "notes/hack.md" }] });
  assert.match(verifiedEvent.content[0]!.text, /event\.outcome\.evidence: an agent cannot mark evidence as verified/);
  const section = json(await call(client, "get_site_section", { key: "services" }));
  const services = [...section.published];
  services[0] = { ...services[0], description: "Drafted by the agent." };
  const savedSection = await call(client, "save_site_section_draft", { key: "services", content: services, version: section.version, sources: [{ file: "docs/services.md" }] });
  assert.equal(savedSection.isError, undefined, savedSection.content[0]!.text);
  assert.equal((await owner.request("GET", "/admin/sections/services")).body.draft[0].description, "Drafted by the agent.");
});

test("publishing clears the agents' notes and never publishes sources; read-only and revoked tokens are limited", async () => {
  const published = await owner.request("POST", "/admin/publish");
  assert.equal(published.status, 200, JSON.stringify(published.body));
  const snapshot = await new Browser(server.url).request("GET", "/public/snapshot", undefined, { authorization: `Bearer ${"b".repeat(40)}` });
  assert.ok(!JSON.stringify(snapshot.body).includes("notes/hack.md"), "sources never reach the site");
  assert.equal(json(await call(client, "get_project", { slug: "synthgraph" })).draftNote, null);

  const reader = await owner.request("POST", "/admin/agent-tokens", { name: "Reader", scopes: ["content:read"] });
  const readOnly = await connect(reader.body.token);
  assert.ok(!(await readOnly.listTools()).tools.some((tool) => tool.name.startsWith("save_")));
  const refused = await call(readOnly, "save_site_section_draft", { key: "services", content: [], sources: [{ file: "x" }] });
  assert.match(refused.content[0]!.text, /lacks the drafts:write scope/);
  await readOnly.close();

  assert.equal((await owner.request("DELETE", `/admin/agent-tokens/${reader.body.id}`)).status, 200);
  await assert.rejects(connect(reader.body.token), /401|token/i, "a revoked token is refused");
  const tokens = await owner.request("GET", "/admin/agent-tokens");
  assert.ok(tokens.body.find((entry: { name: string }) => entry.name === "Reader").revokedAt);
  assert.ok(tokens.body.find((entry: { name: string }) => entry.name === "Claude Code laptop").lastUsedAt);
});
