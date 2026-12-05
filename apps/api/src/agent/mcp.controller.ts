import { Body, Controller, Get, HttpCode, HttpException, Inject, Post, Req, Res } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import type { Config } from "../config.ts";
import { CONFIG } from "../common/tokens.ts";
import { AgentDraftsService } from "./agent-drafts.service.ts";
import { GUIDE_PARTS, guide, type GuidePart } from "./guide.ts";
import { TokensService, type Agent, type Scope } from "./tokens.service.ts";

// MCP server for AI drafts (dashboardTaskList.md D1.2): Streamable HTTP, one JSON response per request (no streaming,
// no sessions). Tools read content and save drafts only; there is no publish, delete, upload or settings tool.

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER = { name: "portfolio-dashboard", version: "1.0.0" };

type Json = Record<string, unknown>;
type Tool = { name: string; description: string; scope: Scope; inputSchema: Json; run: (agent: Agent, args: Json) => Promise<unknown> };

const sourcesSchema = {
  type: "array", minItems: 1, description: "What you read for this draft. Stored beside the draft for the owner; never published.",
  items: { type: "object", additionalProperties: false, properties: { file: { type: "string" }, commit: { type: "string", description: "Commit hash" }, url: { type: "string", description: "https URL" }, note: { type: "string" } } },
};
const common = { sources: sourcesSchema, summary: { type: "string", description: "One or two sentences for the owner: what you changed and why." }, version: { type: "integer", description: "The version get_* returned; the save is refused if the owner changed it since." } };
const slug = { type: "string", pattern: "^[a-z0-9][a-z0-9._-]*$" };

/** A JSON-RPC error that is not a tool failure (unknown method or tool, bad request). */
class RpcError extends Error { constructor(readonly code: number, message: string) { super(message); } }

const detail = (error: unknown): string => {
  if (error instanceof HttpException) {
    const body = error.getResponse();
    return typeof body === "object" && body && "detail" in body ? String((body as Json).detail) : error.message;
  }
  return "the request could not be completed";
};

@Controller("mcp")
export class McpController {
  private readonly tools: Tool[];

  constructor(@Inject(CONFIG) private readonly config: Config, private readonly tokens: TokensService, private readonly drafts: AgentDraftsService) {
    const d = this.drafts;
    this.tools = [
      { name: "get_content_guide", scope: "content:read", description: "The drafting rules, where each field appears on the site, and the JSON Schema the API validates. Call it first, once per part you edit.",
        inputSchema: { type: "object", additionalProperties: false, properties: { part: { type: "string", enum: [...GUIDE_PARTS], description: "project, event or a site section key; omit for the overview" } } },
        run: async (_, args) => {
          if (args.part !== undefined && !(GUIDE_PARTS as readonly unknown[]).includes(args.part)) throw new RpcError(-32602, `part: one of ${GUIDE_PARTS.join(", ")}`);
          return guide(args.part as GuidePart | undefined);
        } },
      { name: "list_projects", scope: "content:read", description: "All projects with whether they are shown, published and have a draft.", inputSchema: { type: "object", additionalProperties: false, properties: {} }, run: () => d.listProjects() },
      { name: "get_project", scope: "content:read", description: "One project: published metadata, the current draft (if any), its version and the note of the last agent draft.",
        inputSchema: { type: "object", additionalProperties: false, required: ["slug"], properties: { slug } }, run: (_, args) => d.getProject(args.slug) },
      { name: "save_project_draft", scope: "drafts:write", description: "Save a project's whole metadata as a draft (validated like the dashboard). A new slug creates a hidden project. Never publishes.",
        inputSchema: { type: "object", additionalProperties: false, required: ["slug", "metadata", "sources"], properties: { slug, metadata: { type: "object", description: "The complete project metadata (see get_content_guide part=project)" }, ...common } },
        run: (agent, args) => d.saveProjectDraft(agent, args) },
      { name: "list_events", scope: "content:read", description: "All events (field log), newest first.", inputSchema: { type: "object", additionalProperties: false, properties: {} }, run: () => d.listEvents() },
      { name: "get_event", scope: "content:read", description: "One event: published content, the current draft (if any), its version and the last agent note.",
        inputSchema: { type: "object", additionalProperties: false, required: ["slug"], properties: { slug } }, run: (_, args) => d.getEvent(args.slug) },
      { name: "save_event_draft", scope: "drafts:write", description: "Save an event as a draft (validated like the dashboard). A new slug creates a draft event. Never publishes.",
        inputSchema: { type: "object", additionalProperties: false, required: ["slug", "event", "sources"], properties: { slug, event: { type: "object", description: "The complete event (see get_content_guide part=event)" }, ...common } },
        run: (agent, args) => d.saveEventDraft(agent, args) },
      { name: "get_site_section", scope: "content:read", description: "One site section (e.g. experience, technologies, services): published content, draft and version.",
        inputSchema: { type: "object", additionalProperties: false, required: ["key"], properties: { key: { type: "string", enum: GUIDE_PARTS.filter((part) => part !== "project" && part !== "event") } } }, run: (_, args) => d.getSection(args.key) },
      { name: "save_site_section_draft", scope: "drafts:write", description: "Save a whole site section as a draft (validated with the whole site). Never publishes.",
        inputSchema: { type: "object", additionalProperties: false, required: ["key", "content", "sources"], properties: { key: { type: "string", enum: GUIDE_PARTS.filter((part) => part !== "project" && part !== "event") }, content: { description: "The whole section (see get_content_guide part=<key>)" }, ...common } },
        run: (agent, args) => d.saveSectionDraft(agent, args) },
    ];
  }

  /** No server-to-client stream is offered. */
  @Get() stream(@Res() response: Response) { response.status(405).set("allow", "POST").end(); }

  @Post() @HttpCode(200) @Throttle({ default: { ttl: 60_000, limit: 60 } })
  async handle(@Req() request: Request, @Body() body: unknown, @Res() response: Response) {
    // A browser page must not drive the agent API (DNS-rebinding and cross-site protection); agents send no Origin.
    const origin = request.get("origin");
    if (origin && origin !== this.config.publicSiteOrigin) return response.status(403).json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "cross-origin request refused" } });
    const agent = await this.tokens.resolve(request.get("authorization"));
    if (!agent) {
      return response.status(401).set("www-authenticate", 'Bearer realm="portfolio-dashboard", error="invalid_token"')
        .json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "an agent token is required (Dashboard → Account → Agent tokens)" } });
    }
    if (Array.isArray(body)) return response.status(400).json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "batches are not supported" } });
    const message = body as Json | null;
    if (!message || message.jsonrpc !== "2.0" || typeof message.method !== "string") return response.status(400).json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "invalid JSON-RPC request" } });
    if (!("id" in message)) return response.status(202).end();   // notifications (initialized, cancelled) need no answer
    const id = message.id as string | number;
    try {
      return response.json({ jsonrpc: "2.0", id, result: await this.dispatch(agent, message.method, (message.params ?? {}) as Json) });
    } catch (error) {
      if (error instanceof RpcError) return response.json({ jsonrpc: "2.0", id, error: { code: error.code, message: error.message } });
      throw error;
    }
  }

  private async dispatch(agent: Agent, method: string, params: Json): Promise<unknown> {
    switch (method) {
      case "initialize": {
        const requested = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
        return {
          protocolVersion: PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0],
          capabilities: { tools: {}, prompts: {} }, serverInfo: SERVER,
          instructions: "Portfolio dashboard: read content and save drafts for the owner to review. Call get_content_guide first. You cannot publish.",
        };
      }
      case "ping": return {};
      case "tools/list": return { tools: this.tools.filter((tool) => agent.scopes.includes(tool.scope)).map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) };
      case "tools/call": {
        const tool = this.tools.find((entry) => entry.name === params.name);
        if (!tool) throw new RpcError(-32602, `unknown tool ${String(params.name)}: this server only reads content and saves drafts (no publish, delete or upload)`);
        if (!agent.scopes.includes(tool.scope)) return { isError: true, content: [{ type: "text", text: `this token lacks the ${tool.scope} scope` }] };
        try {
          const result = await tool.run(agent, (params.arguments ?? {}) as Json);
          return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
        } catch (error) {
          if (error instanceof RpcError) throw error;
          return { isError: true, content: [{ type: "text", text: `Refused: ${detail(error)}` }] };
        }
      }
      case "prompts/list": return { prompts: [PROMPT] };
      case "prompts/get": {
        if (params.name !== PROMPT.name) throw new RpcError(-32602, `unknown prompt ${String(params.name)}`);
        const args = (params.arguments ?? {}) as Record<string, string>;
        if (!args.slug) throw new RpcError(-32602, "argument slug is required");
        return { description: PROMPT.description, messages: [{ role: "user", content: { type: "text", text: caseStudyPrompt(args.slug, args.repository) } }] };
      }
      default: throw new RpcError(-32601, `method ${method} not found`);
    }
  }
}

const PROMPT = {
  name: "draft_case_study",
  description: "Draft a project's case study from its repository, for the owner to review.",
  arguments: [{ name: "slug", description: "The project's slug, e.g. synthgraph", required: true }, { name: "repository", description: "Path or URL of the repository to read (default: the current directory)", required: false }],
};

function caseStudyPrompt(slug: string, repository = "the current repository"): string {
  return `Draft the case study of the portfolio project "${slug}" from ${repository}.

1. Call get_content_guide with part "project" and follow its rules.
2. Call get_project with slug "${slug}" and keep what is already there unless the repository shows it is wrong.
3. Read the repository: README, docs, architecture notes, the main modules, tests and CI config, recent commits.
4. Fill what the sources support: summary, outcome, role, stack, the case study (problem, context, role,
   constraints, architecture text, technical decisions with alternatives and trade-offs, learnings), architecture
   layers and tiers, highlights with evidence "author_reported" (or "prototype").
5. Leave out anything you cannot point to in a file or commit. Do not invent numbers.
6. Call save_project_draft with the whole metadata, the version you read, a two-sentence summary for the owner and
   every file and commit you used as sources. If it is refused, fix the named field and save again.
7. Tell the owner what you drafted, what you left out and why, and that it waits for their review in the dashboard.`;
}
