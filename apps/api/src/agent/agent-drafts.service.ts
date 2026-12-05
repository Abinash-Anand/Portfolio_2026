import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { DataSource } from "typeorm";
import { DATA_SOURCE } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { rows } from "../database/database.ts";
import { ContentService, isSectionKey, type Actor, type SectionKey } from "../content/content.service.ts";
import type { Agent } from "./tokens.service.ts";

export type Source = { file?: string; commit?: string; url?: string; note?: string };
type Entity = "project" | "event" | "section";

/** Sources an agent names for a draft: at least one, each pointing at a file, commit or URL (D1.3). */
export function parseSources(input: unknown): Source[] {
  if (!Array.isArray(input) || input.length === 0) throw new ContractViolation("sources: name at least one source (a file, a commit or a URL you read)");
  if (input.length > 50) throw new ContractViolation("sources: at most 50");
  return input.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new ContractViolation(`sources.${index}: must be an object with file, commit, url or note`);
    const source: Source = {};
    for (const key of ["file", "commit", "url", "note"] as const) {
      const value = (item as Record<string, unknown>)[key];
      if (value === undefined) continue;
      if (typeof value !== "string" || !value.trim() || value.length > 500) throw new ContractViolation(`sources.${index}.${key}: must be text of at most 500 characters`);
      source[key] = value.trim();
    }
    if (!source.file && !source.commit && !source.url) throw new ContractViolation(`sources.${index}: needs a file, a commit or a url`);
    if (source.url && !/^https:\/\//.test(source.url)) throw new ContractViolation(`sources.${index}.url: must start with https://`);
    if (source.commit && !/^[0-9a-f]{7,40}$/i.test(source.commit)) throw new ContractViolation(`sources.${index}.commit: must be a commit hash`);
    return source;
  });
}

/**
 * An agent may keep evidence the owner already marked "verified" but never add it (D1.3): every `evidence: "verified"`
 * in the new content must already exist, as the same item, in the current content.
 */
export function assertNoNewVerified(previous: unknown, next: unknown, base: string): void {
  const known = new Set<string>();
  const collect = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(collect);
    if (!value || typeof value !== "object") return;
    if ((value as Record<string, unknown>).evidence === "verified") known.add(JSON.stringify(value));
    Object.values(value).forEach(collect);
  };
  collect(previous);
  const check = (value: unknown, path: (string | number)[]) => {
    if (Array.isArray(value)) return value.forEach((item, index) => check(item, [...path, index]));
    if (!value || typeof value !== "object") return;
    if ((value as Record<string, unknown>).evidence === "verified" && !known.has(JSON.stringify(value))) {
      throw new ContractViolation(`${[base, ...path, "evidence"].join(".")}: an agent cannot mark evidence as verified; use "author_reported" (the owner verifies)`);
    }
    for (const [key, child] of Object.entries(value)) check(child, [...path, key]);
  };
  check(next, []);
}

const actor = (agent: Agent): Actor => ({ userId: agent.userId, label: `agent: ${agent.name}` });
const optionalVersion = (value: unknown): number | null => {
  if (value === undefined || value === null) return null;
  if (!Number.isInteger(value) || (value as number) < 0) throw new ContractViolation("version: must be the version number get_* returned");
  return value as number;
};
const summaryOf = (value: unknown): string | null => {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.length > 1000) throw new ContractViolation("summary: text of at most 1000 characters");
  return value.trim() || null;
};

/** Reads and draft writes on behalf of an agent, through the same validation as the dashboard (D1.2). */
@Injectable()
export class AgentDraftsService {
  constructor(@Inject(DATA_SOURCE) private readonly db: DataSource, private readonly content: ContentService) {}

  private async note(entity: Entity, key: string) {
    const [row] = await rows(this.db, `select agent, summary, sources, updated_at from draft_notes where entity = $1 and entity_key = $2`, [entity, key]);
    return row ? { agent: row.agent, summary: row.summary, sources: row.sources, updatedAt: row.updated_at } : null;
  }
  private async remember(entity: Entity, key: string, agent: Agent, summary: string | null, sources: Source[]) {
    await this.db.query(
      `insert into draft_notes (entity, entity_key, agent, summary, sources, updated_at) values ($1, $2, $3, $4, $5, now())
       on conflict (entity, entity_key) do update set agent = excluded.agent, summary = excluded.summary, sources = excluded.sources, updated_at = now()`,
      [entity, key, agent.name, summary, JSON.stringify(sources)]);
  }

  async listProjects() {
    return (await this.content.listProjects()).map(({ slug, title, visible, published, hasDraft }: Record<string, any>) => ({ slug, title, visible, published, hasDraft }));
  }
  async getProject(slug: unknown) {
    const project = await this.content.getProject(this.slug(slug));
    return { slug: project.slug, visible: project.visible, version: project.version, published: project.published, draft: project.draft, draftNote: await this.note("project", project.slug) };
  }
  async saveProjectDraft(agent: Agent, input: Record<string, unknown>) {
    const slug = this.slug(input.slug);
    const sources = parseSources(input.sources);
    const summary = summaryOf(input.summary);
    const metadata = input.metadata;
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) throw new ContractViolation("metadata: must be an object (see get_content_guide part=project)");
    const existing = await this.content.getProject(slug).catch((error) => { if (error instanceof ContractViolation && error.getStatus() === HttpStatus.NOT_FOUND) return null; throw error; });
    assertNoNewVerified(existing?.draft ?? existing?.published ?? null, metadata, "metadata");
    let version = optionalVersion(input.version);
    if (!existing) {
      // A new project starts hidden; only the owner shows it on the site.
      const title = (metadata as Record<string, unknown>).title;
      ({ version } = await this.content.createProject({ slug, title }, actor(agent)));
    }
    const saved = await this.content.saveProjectDraft(slug, metadata, version, actor(agent));
    await this.remember("project", slug, agent, summary, sources);
    return { ...saved, created: !existing, visible: existing?.visible ?? false, note: "Saved as a draft. The owner reviews it in the dashboard; nothing is published." };
  }

  async listEvents() {
    return (await this.content.listEvents()).map(({ slug, title, kind, start, published, hasDraft }) => ({ slug, title, kind, start, published, hasDraft }));
  }
  async getEvent(slug: unknown) {
    const event = await this.content.getEvent(this.slug(slug));
    return { ...event, draftNote: await this.note("event", event.slug) };
  }
  async saveEventDraft(agent: Agent, input: Record<string, unknown>) {
    const slug = this.slug(input.slug);
    const sources = parseSources(input.sources);
    const summary = summaryOf(input.summary);
    const event = input.event;
    if (!event || typeof event !== "object" || Array.isArray(event)) throw new ContractViolation("event: must be an object (see get_content_guide part=event)");
    if ((event as Record<string, unknown>).slug !== slug) throw new ContractViolation(`event.slug: must be "${slug}"`);
    const existing = await this.content.getEvent(slug).catch((error) => { if (error instanceof ContractViolation && error.getStatus() === HttpStatus.NOT_FOUND) return null; throw error; });
    assertNoNewVerified(existing?.draft ?? existing?.published ?? null, event, "event");
    const saved = existing
      ? await this.content.saveEventDraft(slug, event, optionalVersion(input.version), actor(agent))
      : await this.content.createEvent(event as Record<string, unknown>, actor(agent));
    await this.remember("event", slug, agent, summary, sources);
    return { ...saved, created: !existing, note: "Saved as a draft. The owner reviews it in the dashboard; nothing is published." };
  }

  async getSection(key: unknown) {
    const section = await this.content.getSection(this.section(key));
    return { ...section, draftNote: await this.note("section", section.key) };
  }
  async saveSectionDraft(agent: Agent, input: Record<string, unknown>) {
    const key = this.section(input.key);
    const sources = parseSources(input.sources);
    const summary = summaryOf(input.summary);
    if (!("content" in input)) throw new ContractViolation("content: required (the whole section, see get_content_guide)");
    const current = await this.content.getSection(key);
    assertNoNewVerified(current.draft ?? current.published, input.content, key);
    const saved = await this.content.saveSection(key, input.content, optionalVersion(input.version), actor(agent));
    await this.remember("section", key, agent, summary, sources);
    return { ...saved, note: "Saved as a draft. The owner reviews it in the dashboard; nothing is published." };
  }

  private slug(value: unknown): string {
    if (typeof value !== "string" || !/^[a-z0-9][a-z0-9._-]*$/.test(value) || value.length > 60) throw new ContractViolation("slug: lowercase letters, digits, dot, dash or underscore");
    return value;
  }
  private section(value: unknown): SectionKey {
    if (typeof value !== "string" || !isSectionKey(value)) throw new ContractViolation("key: an unknown site section; get_content_guide lists them");
    return value;
  }
}
