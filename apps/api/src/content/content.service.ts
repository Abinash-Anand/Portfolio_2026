import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { DataSource, EntityManager } from "typeorm";
import type { PortfolioDocument, PortfolioProjectSource } from "../../../../src/app/domain/portfolioData.ts";
import { validatePortfolioDocument } from "../../../../src/app/application/portfolioContract.ts";
import { upgradePortfolioDocument } from "../../../../src/app/application/upgradeContent.ts";
import { validatePortfolioMetadata } from "../../../../src/app/application/repositoryContract.ts";
import { EventSchema, parseWith } from "../../../../src/schema/content.ts";
import { assertNoPlaceholderIdentity } from "../../../../scripts/build-content.ts";
import type { Config } from "../config.ts";
import { CONFIG, DATA_SOURCE } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { rows } from "../database/database.ts";

/** Every top-level part of the site document except the projects list, edited one at a time in the dashboard. */
export const SECTION_KEYS = ["person", "navigation", "hero", "sections", "projectDetail", "experience", "technologies", "disciplines", "education", "about", "engineeringPrinciples", "services", "contact", "resume", "footer", "pages", "labels", "results"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];
export type View = "published" | "preview";
type Db = DataSource | EntityManager;

const SLUG = /^[a-z0-9][a-z0-9._-]*$/;
const httpsOrNull = (value: unknown, field: string): string | null => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^https:\/\/[^\s]+$/.test(value)) throw new ContractViolation(`${field} must be an https URL or empty`);
  return value;
};
const conflict = (detail: string) => new ContractViolation(detail, HttpStatus.CONFLICT);

export function isSectionKey(key: string): key is SectionKey {
  return (SECTION_KEYS as readonly string[]).includes(key);
}

@Injectable()
export class ContentService {
  constructor(@Inject(CONFIG) private readonly config: Config, @Inject(DATA_SOURCE) private readonly db: DataSource) {}

  // --- Document composition ------------------------------------------------------------------------------------

  /**
   * The site document as it would be published. "preview" overlays drafts on published content; "published" uses
   * published rows only. Returns the keys still missing when the content was never imported.
   */
  async compose(view: View, db: Db = this.db): Promise<{ document: Record<string, unknown>; missing: string[] }> {
    const sections = await rows<{ key: string; status: string; content: unknown }>(db, `select key, status, content from site_sections`);
    const pick = (key: string) => {
      const draft = sections.find((row) => row.key === key && row.status === "draft");
      const published = sections.find((row) => row.key === key && row.status === "published");
      return view === "preview" ? (draft ?? published) : published;
    };
    const document: Record<string, unknown> = { schemaVersion: 3, fixture: false };
    const missing: string[] = [];
    for (const key of SECTION_KEYS) {
      const row = pick(key);
      if (row) document[key] = row.content;
      else if (key === "results") document.results = [];
      else missing.push(key);
    }
    const projectRows = await rows<{ slug: string; repository_url: string | null; live_url: string | null; status: string; metadata: Record<string, unknown> }>(db,
      `select p.slug, p.repository_url, p.live_url, v.status, v.metadata
         from projects p join project_versions v on v.project_id = p.id
        where p.visible order by p.sort_order, p.slug`);
    const projects: PortfolioProjectSource[] = [];
    for (const slug of [...new Set(projectRows.map((row) => row.slug))]) {
      const versions = projectRows.filter((row) => row.slug === slug);
      const version = view === "preview" ? (versions.find((row) => row.status === "draft") ?? versions.find((row) => row.status === "published")) : versions.find((row) => row.status === "published");
      if (!version) continue;   // never published: not on the live site yet
      projects.push({ slug, metadata: { ...(version.metadata as object), schemaVersion: 1, order: projects.length + 1 } as PortfolioProjectSource["metadata"], repositoryUrl: version.repository_url, liveUrl: version.live_url });
    }
    document.projects = projects;
    // A result belongs to its project's case study; a hidden (or deleted) project has none, so its results are left
    // out rather than blocking every publish. They come back when the project is shown again.
    const shown = new Set(projects.map((project) => project.slug));
    if (Array.isArray(document.results)) document.results = (document.results as { source?: { kind?: string; id?: string } }[]).filter((result) => result?.source?.kind !== "project" || shown.has(result.source.id ?? ""));
    const eventRows = await rows<{ slug: string; status: string; content: { start: string } }>(db, `select slug, status, content from events`);
    document.events = [...new Set(eventRows.map((row) => row.slug))]
      .map((slug) => {
        const versions = eventRows.filter((row) => row.slug === slug);
        return view === "preview" ? (versions.find((row) => row.status === "draft") ?? versions.find((row) => row.status === "published")) : versions.find((row) => row.status === "published");
      })
      .filter((row) => row !== undefined)
      .map((row) => row!.content)
      .sort((first, second) => (first.start < second.start ? 1 : first.start > second.start ? -1 : 0));
    return { document, missing };
  }

  /** Full-document validation with the site's own contract; also refuses fixture content and placeholder identity. */
  validateDocument(document: Record<string, unknown>, missing: string[]): PortfolioDocument {
    if (missing.length > 0) throw conflict(`content is incomplete (missing: ${missing.join(", ")}); import portfolio.json first`);
    let validated: PortfolioDocument;
    try {
      validated = validatePortfolioDocument(document, "site");
      assertNoPlaceholderIdentity(validated, "site");
    } catch (error) {
      throw new ContractViolation(error instanceof Error ? error.message : "invalid content");
    }
    return validated;
  }

  async preview(): Promise<{ document: Record<string, unknown> | null; error: string | null; missing: string[] }> {
    const { document, missing } = await this.compose("preview");
    try {
      this.validateDocument(document, missing);
      return { document, error: null, missing };
    } catch (error) {
      return { document: missing.length ? null : document, error: error instanceof Error ? error.message : "invalid content", missing };
    }
  }

  // --- Agent notes (D1.3, D2) ----------------------------------------------------------------------------------------

  /** Who drafted what: the agent's name, when, its summary and sources. Only while the draft exists. */
  async agentNotes(entity: "project" | "event" | "section"): Promise<Map<string, { agent: string; summary: string | null; sources: unknown; updatedAt: string }>> {
    const found = await rows(this.db, `select entity_key, agent, summary, sources, updated_at from draft_notes where entity = $1`, [entity]);
    return new Map(found.map((row) => [row.entity_key, { agent: row.agent, summary: row.summary, sources: row.sources, updatedAt: row.updated_at }]));
  }
  async agentNote(entity: "project" | "event" | "section", key: string) {
    return (await this.agentNotes(entity)).get(key) ?? null;
  }
  /** The owner has reviewed the agent's draft: the note goes, the draft stays. */
  async clearAgentNote(entity: string, key: string, actorId: string) {
    if (!["project", "event", "section"].includes(entity)) throw new ContractViolation(`unknown kind ${entity}`);
    const deleted = await rows(this.db, `delete from draft_notes where entity = $1 and entity_key = $2 returning agent`, [entity, key]);
    if (deleted.length) await revision(this.db, entity, key, "reviewed", null, { agent: deleted[0].agent }, actorId);
    return { entity, key, cleared: deleted.length > 0 };
  }

  // --- Overview -------------------------------------------------------------------------------------------------------

  async overview() {
    const sections = await rows<{ key: string; status: string; version: number; updated_at: string; content: unknown }>(this.db, `select key, status, version, updated_at, content from site_sections`);
    const projects = await this.listProjects();
    const events = await this.listEvents();
    const [job] = await rows(this.db, `select id, state, snapshot_hash, error, created_at, build_fetched_at from publish_jobs order by created_at desc limit 1`);
    const sectionNotes = await this.agentNotes("section");
    const sectionList = SECTION_KEYS.map((key) => ({ key, published: sections.some((row) => row.key === key && row.status === "published"), hasDraft: sections.some((row) => row.key === key && row.status === "draft"), agentDraft: agentDraft(sectionNotes.get(key)) }));
    return {
      initialized: sectionList.filter((section) => section.key !== "results").every((section) => section.published || section.hasDraft),
      pendingChanges: sectionList.filter((section) => section.hasDraft).length + projects.filter((project) => project.hasDraft).length + events.filter((event) => event.hasDraft).length + (await this.pendingStructuralChanges()),
      events,
      experiences: (() => {
        const content = sections.find((section) => section.key === "experience" && section.status === "draft")?.content
          ?? sections.find((section) => section.key === "experience" && section.status === "published")?.content;
        return Array.isArray(content) ? content.flatMap((entry) => entry && typeof entry.id === "string" ? [{ id: entry.id, label: [entry.company, entry.role].filter((part) => typeof part === "string" && part).join(" · ") || entry.id }] : []) : [];
      })(),
      sections: sectionList,
      projects,
      latestPublish: job ? publishSummary(job) : null,
    };
  }

  /** Visibility, order, links and deletions are not drafted; they count as pending until the next publish. */
  private async pendingStructuralChanges(): Promise<number> {
    const [last] = await rows<{ created_at: string }>(this.db, `select created_at from publish_jobs order by created_at desc limit 1`);
    const [changes] = await rows<{ n: number }>(this.db,
      `select count(*)::int as n from revisions where (entity = 'project' and action in ('settings', 'reorder', 'delete') or entity = 'event' and action = 'delete') and ($1::timestamptz is null or created_at > $1)`, [last?.created_at ?? null]);
    const [documents] = await rows<{ n: number }>(this.db, `select count(*)::int as n from documents where status = 'draft'`);
    return changes.n + documents.n;
  }

  // --- Site sections ---------------------------------------------------------------------------------------------------

  async getSection(key: SectionKey) {
    const found = await rows<{ status: string; content: unknown; version: number; updated_at: string }>(this.db, `select status, content, version, updated_at from site_sections where key = $1`, [key]);
    const draft = found.find((row) => row.status === "draft");
    const published = found.find((row) => row.status === "published");
    return { key, published: published?.content ?? null, draft: draft?.content ?? null, version: draft?.version ?? published?.version ?? 0 };
  }

  async saveSection(key: SectionKey, content: unknown, ifMatch: number | null, actorId: Actor) {
    return this.db.transaction(async (db) => {
      await db.query(`select pg_advisory_xact_lock(hashtext('content'))`);
      const current = await rows<{ status: string; content: unknown; version: number }>(db, `select status, content, version from site_sections where key = $1`, [key]);
      const version = current.find((row) => row.status === "draft")?.version ?? current.find((row) => row.status === "published")?.version ?? 0;
      if (ifMatch !== null && ifMatch !== version) throw conflict(`section ${key} changed since you loaded it (version ${version}); reload`);
      const { document, missing } = await this.compose("preview", db);
      document[key] = content;
      if (key === "results" && Array.isArray(content)) {
        // A result may point at a hidden project (it shows again when the project does), never at an unknown one.
        const known = new Set((await rows<{ slug: string }>(db, `select slug from projects`)).map((row) => row.slug));
        const shown = new Set((document.projects as { slug: string }[]).map((project) => project.slug));
        content.forEach((result: { source?: { kind?: string; id?: string } }, index) => {
          if (result?.source?.kind === "project" && !known.has(result.source.id ?? "")) throw new ContractViolation(`site.results[${index}].source.id: unknown project ${result.source.id}`);
        });
        document.results = content.filter((result: { source?: { kind?: string; id?: string } }) => result?.source?.kind !== "project" || shown.has(result.source.id ?? ""));
      }
      this.validateDocument(document, missing.filter((item) => item !== key));
      await db.query(
        `insert into site_sections (key, status, content, version, updated_at) values ($1, 'draft', $2, $3, now())
         on conflict (key, status) do update set content = excluded.content, version = excluded.version, updated_at = now()`,
        [key, JSON.stringify(content), version + 1],
      );
      await revision(db, "section", key, "update", current.find((row) => row.status === "draft")?.content ?? current.find((row) => row.status === "published")?.content ?? null, content, actorId);
      return { key, version: version + 1 };
    });
  }

  async discardSectionDraft(key: SectionKey, actorId: string) {
    const deleted = await rows(this.db, `delete from site_sections where key = $1 and status = 'draft' returning content`, [key]);
    await this.db.query(`delete from draft_notes where entity = 'section' and entity_key = $1`, [key]);
    if (deleted.length) await revision(this.db, "section", key, "discard", deleted[0].content, null, actorId);
    return { key, discarded: deleted.length > 0 };
  }

  // --- Projects ------------------------------------------------------------------------------------------------------------

  async listProjects() {
    const notes = await this.agentNotes("project");
    const found = await rows(this.db,
      `select p.slug, p.visible, p.sort_order, p.repository_url, p.live_url, p.updated_at,
              d.metadata as draft, d.version as draft_version, pub.metadata as published, pub.version as published_version
         from projects p
         left join project_versions d on d.project_id = p.id and d.status = 'draft'
         left join project_versions pub on pub.project_id = p.id and pub.status = 'published'
        order by p.sort_order, p.slug`);
    return found.map((row) => ({
      slug: row.slug, title: (row.draft ?? row.published)?.title ?? row.slug, visible: row.visible, hasSummary: Boolean((row.draft ?? row.published)?.summary?.trim()), sortOrder: row.sort_order,
      repositoryUrl: row.repository_url, liveUrl: row.live_url, published: row.published !== null, hasDraft: row.draft !== null,
      version: row.draft_version ?? row.published_version ?? 0, updatedAt: row.updated_at, agentDraft: agentDraft(notes.get(row.slug)),
    }));
  }

  async getProject(slug: string) {
    const [project] = await rows(this.db, `select id, slug, visible, sort_order, repository_url, live_url from projects where slug = $1`, [slug]);
    if (!project) throw new ContractViolation(`unknown project ${slug}`, HttpStatus.NOT_FOUND);
    const versions = await rows<{ status: string; metadata: unknown; version: number }>(this.db, `select status, metadata, version from project_versions where project_id = $1`, [project.id]);
    const draft = versions.find((row) => row.status === "draft");
    const published = versions.find((row) => row.status === "published");
    return {
      slug, visible: project.visible, sortOrder: project.sort_order, repositoryUrl: project.repository_url, liveUrl: project.live_url,
      published: published?.metadata ?? null, draft: draft?.metadata ?? null, version: draft?.version ?? published?.version ?? 0,
    };
  }

  /** Validates project metadata with the site's contract. `order` is managed by the dashboard's ordering, not here. */
  private validateMetadata(slug: string, metadata: unknown) {
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) throw new ContractViolation("metadata must be an object");
    const { order: _order, ...rest } = metadata as Record<string, unknown>;
    const candidate = { schemaVersion: 1, ...rest };
    try {
      const validated = validatePortfolioMetadata(candidate, `projects.${slug}`);
      if (validated.caseStudyContent && validated.caseStudyContent.projectSlug !== slug) throw new Error(`projects.${slug}: caseStudyContent.projectSlug must be "${slug}"`);
      if (!validated.title?.trim()) throw new Error(`projects.${slug}: title is required`);
    } catch (error) {
      throw new ContractViolation(error instanceof Error ? error.message : "invalid project metadata");
    }
    return candidate;
  }

  async createProject(input: { slug?: unknown; title?: unknown }, actorId: Actor) {
    const slug = typeof input.slug === "string" ? input.slug.trim() : "";
    if (!SLUG.test(slug) || slug.length > 60) throw new ContractViolation("slug must be lowercase letters, digits, dot, dash or underscore (it becomes /projects/<slug>)");
    const metadata = this.validateMetadata(slug, { title: typeof input.title === "string" ? input.title.trim() : "" });
    return this.db.transaction(async (db) => {
      if ((await rows(db, `select 1 from projects where slug = $1`, [slug])).length) throw conflict(`a project with slug ${slug} already exists`);
      const [{ next }] = await rows<{ next: number }>(db, `select coalesce(max(sort_order), 0) + 1 as next from projects`);
      const [project] = await rows(db, `insert into projects (slug, sort_order) values ($1, $2) returning id`, [slug, next]);
      await db.query(`insert into project_versions (project_id, status, metadata) values ($1, 'draft', $2)`, [project.id, JSON.stringify(metadata)]);
      await revision(db, "project", slug, "create", null, metadata, actorId);
      return { slug, version: 1 };
    });
  }

  async saveProjectDraft(slug: string, metadata: unknown, ifMatch: number | null, actorId: Actor) {
    const validated = this.validateMetadata(slug, metadata);
    return this.db.transaction(async (db) => {
      const [project] = await rows(db, `select id from projects where slug = $1 for update`, [slug]);
      if (!project) throw new ContractViolation(`unknown project ${slug}`, HttpStatus.NOT_FOUND);
      const versions = await rows<{ status: string; metadata: unknown; version: number }>(db, `select status, metadata, version from project_versions where project_id = $1`, [project.id]);
      const current = versions.find((row) => row.status === "draft") ?? versions.find((row) => row.status === "published");
      const version = current?.version ?? 0;
      if (ifMatch !== null && ifMatch !== version) throw conflict(`project ${slug} changed since you loaded it (version ${version}); reload`);
      await db.query(
        `insert into project_versions (project_id, status, metadata, version, updated_at) values ($1, 'draft', $2, $3, now())
         on conflict (project_id, status) do update set metadata = excluded.metadata, version = excluded.version, updated_at = now()`,
        [project.id, JSON.stringify(validated), version + 1],
      );
      await db.query(`update projects set updated_at = now() where id = $1`, [project.id]);
      await revision(db, "project", slug, "update", current?.metadata ?? null, validated, actorId);
      return { slug, version: version + 1 };
    });
  }

  async updateProjectSettings(slug: string, input: Record<string, unknown>, actorId: string) {
    const [project] = await rows(this.db, `select id, visible, repository_url, live_url from projects where slug = $1`, [slug]);
    if (!project) throw new ContractViolation(`unknown project ${slug}`, HttpStatus.NOT_FOUND);
    const next = {
      visible: input.visible === undefined ? project.visible : input.visible,
      repositoryUrl: "repositoryUrl" in input ? httpsOrNull(input.repositoryUrl, "repositoryUrl") : project.repository_url,
      liveUrl: "liveUrl" in input ? httpsOrNull(input.liveUrl, "liveUrl") : project.live_url,
    };
    if (typeof next.visible !== "boolean") throw new ContractViolation("visible must be true or false");
    await this.db.query(`update projects set visible = $2, repository_url = $3, live_url = $4, updated_at = now() where id = $1`, [project.id, next.visible, next.repositoryUrl, next.liveUrl]);
    await revision(this.db, "project", slug, "settings", { visible: project.visible, repositoryUrl: project.repository_url, liveUrl: project.live_url }, next, actorId);
    return { slug, ...next };
  }

  async reorderProjects(slugs: unknown, actorId: string) {
    if (!Array.isArray(slugs) || slugs.some((slug) => typeof slug !== "string")) throw new ContractViolation("slugs must be an array of project slugs");
    return this.db.transaction(async (db) => {
      const existing = (await rows<{ slug: string }>(db, `select slug from projects order by sort_order, slug for update`)).map((row) => row.slug);
      if (slugs.length !== existing.length || new Set(slugs).size !== slugs.length || slugs.some((slug) => !existing.includes(slug))) throw new ContractViolation("slugs must list every project exactly once");
      for (const [index, slug] of slugs.entries()) await db.query(`update projects set sort_order = $2 where slug = $1`, [slug, index + 1]);
      await revision(db, "project", "*", "reorder", existing, slugs, actorId);
      return { order: slugs };
    });
  }

  async discardProjectDraft(slug: string, actorId: string) {
    const project = await this.getProject(slug);
    if (!project.published) throw conflict(`project ${slug} was never published; delete it instead`);
    await this.db.query(`delete from project_versions where status = 'draft' and project_id = (select id from projects where slug = $1)`, [slug]);
    await this.db.query(`delete from draft_notes where entity = 'project' and entity_key = $1`, [slug]);
    await revision(this.db, "project", slug, "discard", project.draft, null, actorId);
    return { slug, discarded: project.draft !== null };
  }

  async deleteProject(slug: string, actorId: string) {
    const project = await this.getProject(slug);
    // Results must name an existing project, so deleting one they point at would make every later publish fail.
    // (Events and tool lists simply leave a missing project out.) Refuse, and say exactly what to change.
    const { document } = await this.compose("preview");
    const results = ((document.results ?? []) as { value: string; label: string; source: { kind: string; id: string } }[])
      .filter((result) => result.source.kind === "project" && result.source.id === slug);
    if (results.length) {
      const named = results.map((result) => `“${result.value} ${result.label}”`).join(", ");
      throw new ContractViolation(`${results.length === 1 ? "A result points" : `${results.length} results point`} at this project: ${named}. Remove ${results.length === 1 ? "it" : "them"} under Site content → Results first, or hide the project instead (hiding keeps everything).`, HttpStatus.CONFLICT);
    }
    await this.db.query(`delete from projects where slug = $1`, [slug]);
    await this.db.query(`delete from draft_notes where entity = 'project' and entity_key = $1`, [slug]);
    await revision(this.db, "project", slug, "delete", project, null, actorId);
    return { slug, deleted: true };
  }

  async revisions(entity: string | undefined, key: string | undefined) {
    return rows(this.db,
      `select id, entity, entity_key, action, actor_label, created_at from revisions where ($1::text is null or entity = $1) and ($2::text is null or entity_key = $2) order by created_at desc, id desc limit 50`,
      [entity ?? null, key ?? null]);
  }

  // --- Events ----------------------------------------------------------------------------------------------------------------

  async listEvents() {
    const notes = await this.agentNotes("event");
    const found = await rows<{ slug: string; status: string; content: { title: string; start: string; kind: string }; version: number; updated_at: string }>(this.db, `select slug, status, content, version, updated_at from events`);
    return [...new Set(found.map((row) => row.slug))].map((slug) => {
      const draft = found.find((row) => row.slug === slug && row.status === "draft");
      const published = found.find((row) => row.slug === slug && row.status === "published");
      const current = (draft ?? published)!;
      return { slug, title: current.content.title, kind: current.content.kind, start: current.content.start, published: published !== undefined, hasDraft: draft !== undefined, version: current.version, updatedAt: current.updated_at, agentDraft: agentDraft(notes.get(slug)) };
    }).sort((first, second) => (first.start < second.start ? 1 : -1));
  }

  async getEvent(slug: string) {
    const found = await rows<{ status: string; content: unknown; version: number }>(this.db, `select status, content, version from events where slug = $1`, [slug]);
    if (found.length === 0) throw new ContractViolation(`unknown event ${slug}`, HttpStatus.NOT_FOUND);
    const draft = found.find((row) => row.status === "draft");
    const published = found.find((row) => row.status === "published");
    return { slug, published: published?.content ?? null, draft: draft?.content ?? null, version: draft?.version ?? published?.version ?? 0 };
  }

  /** New event as a draft; it reaches the site on the next publish. */
  async createEvent(input: Record<string, unknown>, actorId: Actor) {
    const event = { links: [], ...input };
    this.validateEvent(event, typeof input.slug === "string" ? input.slug : "new");
    const slug = (event as unknown as { slug: string }).slug;
    return this.db.transaction(async (db) => {
      await db.query(`select pg_advisory_xact_lock(hashtext('content'))`);
      const [existing] = await rows(db, `select 1 from events where slug = $1 limit 1`, [slug]);
      if (existing) throw conflict(`an event with the slug ${slug} already exists`);
      await this.assertDocumentStillValid(db, slug, event);
      await db.query(`insert into events (slug, status, content) values ($1, 'draft', $2)`, [slug, JSON.stringify(event)]);
      await revision(db, "event", slug, "create", null, event, actorId);
      return { slug, version: 1 };
    });
  }

  async saveEventDraft(slug: string, content: unknown, ifMatch: number | null, actorId: Actor) {
    const event = this.validateEvent(content, slug);
    if (event.slug !== slug) throw new ContractViolation("the slug cannot change; create a new event instead");
    return this.db.transaction(async (db) => {
      await db.query(`select pg_advisory_xact_lock(hashtext('content'))`);
      const current = await rows<{ status: string; content: unknown; version: number }>(db, `select status, content, version from events where slug = $1`, [slug]);
      if (current.length === 0) throw new ContractViolation(`unknown event ${slug}`, HttpStatus.NOT_FOUND);
      const version = current.find((row) => row.status === "draft")?.version ?? current.find((row) => row.status === "published")!.version;
      if (ifMatch !== null && ifMatch !== version) throw conflict(`event ${slug} changed since you loaded it (version ${version}); reload`);
      await this.assertDocumentStillValid(db, slug, event);
      await db.query(
        `insert into events (slug, status, content, version, updated_at) values ($1, 'draft', $2, $3, now())
         on conflict (slug, status) do update set content = excluded.content, version = excluded.version, updated_at = now()`,
        [slug, JSON.stringify(event), version + 1],
      );
      await revision(db, "event", slug, "update", current.find((row) => row.status === "draft")?.content ?? current.find((row) => row.status === "published")?.content ?? null, event, actorId);
      return { slug, version: version + 1 };
    });
  }

  async discardEventDraft(slug: string, actorId: string) {
    const deleted = await rows(this.db, `delete from events where slug = $1 and status = 'draft' returning content`, [slug]);
    await this.db.query(`delete from draft_notes where entity = 'event' and entity_key = $1`, [slug]);
    if (deleted.length) await revision(this.db, "event", slug, "discard", deleted[0].content, null, actorId);
    return { slug, discarded: deleted.length > 0 };
  }

  /** Removes the event; the live site loses it on the next publish. */
  async deleteEvent(slug: string, actorId: string) {
    const deleted = await rows(this.db, `delete from events where slug = $1 returning status, content`, [slug]);
    await this.db.query(`delete from draft_notes where entity = 'event' and entity_key = $1`, [slug]);
    if (deleted.length === 0) throw new ContractViolation(`unknown event ${slug}`, HttpStatus.NOT_FOUND);
    // Only removing a published event changes the live site; a draft-only event leaves nothing to publish.
    const wasPublished = deleted.some((row) => row.status === "published");
    await revision(this.db, "event", slug, wasPublished ? "delete" : "discard", deleted[0].content, null, actorId);
    return { slug, deleted: true };
  }

  private validateEvent(content: unknown, slug: string) {
    try {
      return parseWith(EventSchema, content, `events.${slug}`) as { slug: string };
    } catch (error) {
      throw new ContractViolation(error instanceof Error ? error.message : "invalid event");
    }
  }

  /** The whole site must stay valid with this event in it (discipline references, unique slugs). */
  private async assertDocumentStillValid(db: Db, slug: string, event: unknown) {
    const { document, missing } = await this.compose("preview", db);
    document.events = [...(document.events as { slug: string }[]).filter((item) => item.slug !== slug), event];
    this.validateDocument(document, missing);
  }

  // --- Import / export ------------------------------------------------------------------------------------------------------

  /** One-time import of a portfolio.json document as published content (refuses to overwrite unless `replace`). */
  async importDocument(input: unknown, replace: boolean, actorId: string) {
    let document: PortfolioDocument;
    try {
      // Older exports (schemaVersion 2) are upgraded with the same function as the repository migration.
      document = validatePortfolioDocument(upgradePortfolioDocument(input), "import");
    } catch (error) {
      throw new ContractViolation(error instanceof Error ? error.message : "invalid document");
    }
    if (document.fixture && this.config.secureCookies) throw new ContractViolation("fixture content cannot be imported into a production dashboard");
    return this.db.transaction(async (db) => {
      await db.query(`select pg_advisory_xact_lock(hashtext('content'))`);
      const [{ n }] = await rows<{ n: number }>(db, `select (select count(*) from site_sections) + (select count(*) from projects) as n`);
      if (Number(n) > 0 && !replace) throw conflict("the dashboard already has content; import with replace=true to overwrite it");
      await db.query(`delete from project_versions; delete from projects; delete from site_sections; delete from events;`);
      for (const key of SECTION_KEYS) {
        await db.query(`insert into site_sections (key, status, content) values ($1, 'published', $2)`, [key, JSON.stringify((document as Record<string, unknown>)[key] ?? null)]);
      }
      const ordered = [...document.projects].sort((a, b) => (a.metadata.order ?? Number.MAX_SAFE_INTEGER) - (b.metadata.order ?? Number.MAX_SAFE_INTEGER) || (a.slug < b.slug ? -1 : 1));
      for (const [index, source] of ordered.entries()) {
        const { order: _order, hidden, ...metadata } = source.metadata as unknown as Record<string, unknown>;
        const [project] = await rows(db, `insert into projects (slug, visible, sort_order, repository_url, live_url) values ($1, $2, $3, $4, $5) returning id`,
          [source.slug, hidden !== true, index + 1, source.repositoryUrl, source.liveUrl]);
        await db.query(`insert into project_versions (project_id, status, metadata) values ($1, 'published', $2)`, [project.id, JSON.stringify(metadata)]);
      }
      for (const event of document.events) await db.query(`insert into events (slug, status, content) values ($1, 'published', $2)`, [event.slug, JSON.stringify(event)]);
      await revision(db, "site", "*", "import", null, { sections: SECTION_KEYS.length, projects: ordered.length, events: document.events.length }, actorId);
      return { sections: SECTION_KEYS.length, projects: ordered.length, events: document.events.length };
    });
  }

  /** Published content in portfolio.json shape (for a backup, or to roll back to the repository file). */
  async exportDocument() {
    const { document, missing } = await this.compose("published");
    return this.validateDocument(document, missing);
  }
}

/** `actor`: the signed-in owner's id, or an agent (its owner's id plus a label such as "agent: Claude Code laptop"). */
export type Actor = string | { readonly userId: string; readonly label: string };
export async function revision(db: Db, entity: string, key: string, action: string, before: unknown, after: unknown, actor: Actor | null): Promise<void> {
  const [actorId, label] = actor === null ? [null, null] : typeof actor === "string" ? [actor, null] : [actor.userId, actor.label];
  await db.query(`insert into revisions (entity, entity_key, action, before, after, actor_id, actor_label) values ($1, $2, $3, $4, $5, $6, $7)`,
    [entity, key, action, before === null || before === undefined ? null : JSON.stringify(before), after === null || after === undefined ? null : JSON.stringify(after), actorId, label]);
}

/** What a list shows about an agent's draft: who and when (the sources are on the item itself). */
function agentDraft(note: { agent: string; updatedAt: string } | undefined) {
  return note ? { agent: note.agent, updatedAt: note.updatedAt } : null;
}

export function publishSummary(job: Record<string, any>) {
  return { id: job.id, state: job.state, hash: job.snapshot_hash, error: job.error, createdAt: job.created_at, buildFetchedAt: job.build_fetched_at };
}
