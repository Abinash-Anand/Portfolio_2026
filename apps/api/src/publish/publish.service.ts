import { HttpStatus, Inject, Injectable, Logger } from "@nestjs/common";
import { createHash } from "node:crypto";
import type { DataSource } from "typeorm";
import type { Config } from "../config.ts";
import { CONFIG, DATA_SOURCE } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { rows } from "../database/database.ts";
import { ContentService, publishSummary, revision } from "../content/content.service.ts";
import { canonicalJson } from "../../../../src/app/application/canonicalJson.ts";

@Injectable()
export class PublishService {
  private readonly logger = new Logger("Publish");
  /** Replaceable in tests; production uses global fetch. */
  request: typeof fetch = fetch;

  constructor(@Inject(CONFIG) private readonly config: Config, @Inject(DATA_SOURCE) private readonly db: DataSource, private readonly content: ContentService) {}

  /**
   * Whole-site atomic publish: validate drafts-over-published as one document, promote every draft, freeze the
   * snapshot the build will read, then ask Vercel to rebuild. Any validation error publishes nothing.
   */
  async publish(actorId: string) {
    const job = await this.db.transaction(async (db) => {
      await db.query(`select pg_advisory_xact_lock(hashtext('content'))`);
      const { document, missing } = await this.content.compose("preview", db);
      const validated = JSON.parse(JSON.stringify(this.content.validateDocument(document, missing)));
      const bundle = JSON.parse(JSON.stringify(await this.content.composeBundle("preview", db)));
      await db.query(`insert into site_sections (key, status, content, version, updated_at)
                        select key, 'published', content, version, now() from site_sections where status = 'draft'
                      on conflict (key, status) do update set content = excluded.content, version = excluded.version, updated_at = now()`);
      await db.query(`delete from site_sections where status = 'draft'`);
      await db.query(`insert into project_versions (project_id, status, metadata, version, updated_at)
                        select project_id, 'published', metadata, version, now() from project_versions where status = 'draft'
                      on conflict (project_id, status) do update set metadata = excluded.metadata, version = excluded.version, updated_at = now()`);
      await db.query(`delete from project_versions where status = 'draft'`);
      await db.query(`insert into events (slug, status, content, version, updated_at)
                        select slug, 'published', content, version, now() from events where status = 'draft'
                      on conflict (slug, status) do update set content = excluded.content, version = excluded.version, updated_at = now()`);
      await db.query(`delete from events where status = 'draft'`);
      await db.query(`insert into site_sections (key, status, content, version, updated_at)
                        select key, 'published', content, version, now() from site_sections where key like '@bundle:%' and status = 'draft'
                      on conflict (key, status) do update set content = excluded.content, version = excluded.version, updated_at = now()`);
      await db.query(`delete from site_sections where key like '@bundle:%' and status = 'draft'`);
      const hash = createHash("sha256").update(canonicalJson({ document: validated, bundle })).digest("hex");
      const [created] = await rows(db, `insert into publish_jobs (state, snapshot, snapshot_hash, requested_by) values ('published', '{}', $1, $2) returning id, created_at`, [hash, actorId]);
      const snapshot = { schemaVersion: 2, source: { mode: "api", hash, publishedAt: new Date(created.created_at).toISOString(), jobId: created.id }, document: validated, bundle };
      await db.query(`update publish_jobs set snapshot = $2 where id = $1`, [created.id, JSON.stringify(snapshot)]);
      await revision(db, "site", "*", "publish", null, { jobId: created.id, hash }, actorId);
      return created.id as string;
    });
    await this.triggerDeploy(job);
    return this.job(job);
  }

  /** Calls the Vercel deploy hook (3 attempts). Content is already published; a failure only delays the rebuild. */
  async triggerDeploy(jobId: string): Promise<void> {
    if (!this.config.deployHookUrl) return;
    let lastError = "unknown error";
    for (const delay of [0, 1000, 3000]) {
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
      try {
        const response = await this.request(this.config.deployHookUrl, { method: "POST", signal: AbortSignal.timeout(10_000) });
        if (response.ok) {
          await this.db.query(`update publish_jobs set state = 'triggered', error = null, updated_at = now() where id = $1`, [jobId]);
          return;
        }
        lastError = `deploy hook responded ${response.status}`;
      } catch (error) {
        lastError = error instanceof Error && error.name === "TimeoutError" ? "deploy hook timed out" : "deploy hook unreachable";
      }
    }
    this.logger.warn(`publish ${jobId}: ${lastError}`);
    await this.db.query(`update publish_jobs set state = 'failed', error = $2, updated_at = now() where id = $1`, [jobId, `${lastError}; content is published, use Redeploy to retry`]);
  }

  async redeployLatest() {
    const [latest] = await rows(this.db, `select id from publish_jobs order by created_at desc limit 1`);
    if (!latest) throw new ContractViolation("nothing has been published yet", HttpStatus.CONFLICT);
    if (!this.config.deployHookUrl) throw new ContractViolation("VERCEL_DEPLOY_HOOK_URL is not configured", HttpStatus.CONFLICT);
    await this.triggerDeploy(latest.id);
    return this.job(latest.id);
  }

  async job(id: string) {
    const [job] = await rows(this.db, `select id, state, snapshot_hash, error, created_at, build_fetched_at from publish_jobs where id = $1`, [id]);
    return publishSummary(job);
  }

  async recent() {
    return (await rows(this.db, `select id, state, snapshot_hash, error, created_at, build_fetched_at from publish_jobs order by created_at desc limit 20`)).map(publishSummary);
  }

  /** The newest published snapshot; marks that the build fetched it. */
  async latestSnapshot(): Promise<{ hash: string; snapshot: unknown } | null> {
    const [latest] = await rows(this.db, `select id, snapshot, snapshot_hash from publish_jobs order by created_at desc limit 1`);
    if (!latest) return null;
    await this.db.query(`update publish_jobs set build_fetched_at = now(), state = case when state = 'failed' then state else 'built' end, updated_at = now() where id = $1`, [latest.id]);
    return { hash: latest.snapshot_hash, snapshot: latest.snapshot };
  }
}
