import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { DataSource, EntityManager } from "typeorm";
import { DATA_SOURCE } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { rows } from "../database/database.ts";
import { configPresentation } from "../../../../config/presentation.ts";
import { parsePresentation, type Presentation } from "../../../../src/schema/presentation.ts";
import { registeredTypeNames } from "../../../../src/registry/registeredTypes.ts";
import { revision } from "./content.service.ts";

type Db = DataSource | EntityManager;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
/** `stored` with every key it lacks taken from `defaults`, recursively; stored values always win. */
export function withDefaults<T>(defaults: T, stored: unknown): T {
  if (!isRecord(defaults) || !isRecord(stored)) return stored as T;
  const merged: Record<string, unknown> = { ...defaults };
  for (const [key, value] of Object.entries(stored)) merged[key] = key in defaults ? withDefaults(defaults[key as keyof T], value) : value;
  return merged as T;
}
const knownTypes = new Set(registeredTypeNames);
export const documentKey = /^(theme|site|page:[a-z][a-z0-9-]{0,40})$/;

/**
 * Presentation documents: the theme, the site (routes, chrome) and each page. A document with no row is the repository's
 * config/ default, so the site renders identically until the owner edits something. Every save validates the whole
 * presentation (drafts over published) with the same schemas the site uses, including the registered component types.
 */
@Injectable()
export class DocumentsService {
  constructor(@Inject(DATA_SOURCE) private readonly db: DataSource) {}

  /** Defaults, then published rows, then (for "preview") drafts. */
  async compose(view: "published" | "preview", db: Db = this.db): Promise<Presentation> {
    const found = await rows<{ key: string; status: string; content: unknown }>(db, `select key, status, content from documents`);
    const pick = (key: string) => (view === "preview" ? found.find((row) => row.key === key && row.status === "draft") : undefined) ?? found.find((row) => row.key === key && row.status === "published");
    const pages: Record<string, unknown> = { ...configPresentation.pages };
    for (const key of new Set(found.map((row) => row.key).filter((key) => key.startsWith("page:")))) pages[key.slice(5)] = pick(key)!.content;
    const theme = pick("theme")?.content;
    // A customised theme is stored whole; tokens added to config/theme.json after it was saved come from the defaults.
    return { theme: theme ? withDefaults(configPresentation.theme, theme) : configPresentation.theme, site: pick("site")?.content ?? configPresentation.site, pages };
  }

  validate(presentation: Presentation): Presentation {
    try { parsePresentation(presentation, knownTypes); } catch (error) { throw new ContractViolation(error instanceof Error ? error.message : "invalid presentation"); }
    return presentation;
  }

  async list() {
    const found = await rows<{ key: string; status: string; version: number }>(this.db, `select key, status, version from documents`);
    const keys = ["theme", "site", ...Object.keys(configPresentation.pages).map((id) => `page:${id}`)];
    return keys.map((key) => ({ key, customized: found.some((row) => row.key === key && row.status === "published"), hasDraft: found.some((row) => row.key === key && row.status === "draft") }));
  }

  async get(key: string) {
    this.assertKey(key);
    const found = await rows<{ status: string; content: unknown; version: number }>(this.db, `select status, content, version from documents where key = $1`, [key]);
    const draft = found.find((row) => row.status === "draft");
    const published = found.find((row) => row.status === "published");
    return { key, published: published?.content ?? this.defaultFor(key), draft: draft?.content ?? null, customized: published !== undefined, version: draft?.version ?? published?.version ?? 0 };
  }

  async save(key: string, content: unknown, ifMatch: number | null, actorId: string) {
    this.assertKey(key);
    return this.db.transaction(async (db) => {
      await db.query(`select pg_advisory_xact_lock(hashtext('content'))`);
      const current = await rows<{ status: string; content: unknown; version: number }>(db, `select status, content, version from documents where key = $1`, [key]);
      const version = current.find((row) => row.status === "draft")?.version ?? current.find((row) => row.status === "published")?.version ?? 0;
      if (ifMatch !== null && ifMatch !== version) throw new ContractViolation(`document ${key} changed since you loaded it (version ${version}); reload`, HttpStatus.CONFLICT);
      const presentation = await this.compose("preview", db);
      const next: Presentation = key === "theme" ? { ...presentation, theme: content } : key === "site" ? { ...presentation, site: content } : { ...presentation, pages: { ...presentation.pages, [key.slice(5)]: content } };
      this.validate(next);
      await db.query(
        `insert into documents (key, status, content, version, updated_at) values ($1, 'draft', $2, $3, now())
         on conflict (key, status) do update set content = excluded.content, version = excluded.version, updated_at = now()`,
        [key, JSON.stringify(content), version + 1],
      );
      await revision(db, "document", key, "update", current.find((row) => row.status === "draft")?.content ?? current.find((row) => row.status === "published")?.content ?? null, content, actorId);
      return { key, version: version + 1 };
    });
  }

  async discard(key: string, actorId: string) {
    this.assertKey(key);
    const deleted = await rows(this.db, `delete from documents where key = $1 and status = 'draft' returning content`, [key]);
    if (deleted.length) await revision(this.db, "document", key, "discard", deleted[0].content, null, actorId);
    return { key, discarded: deleted.length > 0 };
  }

  /** Publish step (inside the publish transaction): promote drafts. */
  async promote(db: Db): Promise<void> {
    await db.query(`insert into documents (key, status, content, version, updated_at)
                      select key, 'published', content, version, now() from documents where status = 'draft'
                    on conflict (key, status) do update set content = excluded.content, version = excluded.version, updated_at = now()`);
    await db.query(`delete from documents where status = 'draft'`);
  }

  async pendingCount(db: Db = this.db): Promise<number> {
    const [{ n }] = await rows<{ n: number }>(db, `select count(*)::int as n from documents where status = 'draft'`);
    return Number(n);
  }

  private defaultFor(key: string): unknown {
    if (key === "theme") return configPresentation.theme;
    if (key === "site") return configPresentation.site;
    return configPresentation.pages[key.slice(5)] ?? null;
  }

  private assertKey(key: string) {
    if (!documentKey.test(key)) throw new ContractViolation("unknown document; use theme, site or page:<id>", HttpStatus.NOT_FOUND);
    if (key.startsWith("page:") && !Object.hasOwn(configPresentation.pages, key.slice(5))) throw new ContractViolation(`there is no page ${key.slice(5)}; new pages are added in code`, HttpStatus.NOT_FOUND);
  }
}
