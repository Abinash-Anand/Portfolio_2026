import { DataSource } from "typeorm";
import { Initial1764720000000 } from "./migrations/0001-initial.ts";
import { MagicLinks1764806400000 } from "./migrations/0002-magic-links.ts";
import { DatedContent1764892800000 } from "./migrations/0003-dated-content.ts";
import { Disciplines1764979200000 } from "./migrations/0004-disciplines.ts";
import { Events1765065600000 } from "./migrations/0005-events.ts";
import { Assets1765152000000 } from "./migrations/0006-assets.ts";
import { Pages1765238400000 } from "./migrations/0007-pages.ts";
import { NewSections1765324800000 } from "./migrations/0008-new-sections.ts";
import { Documents1765411200000 } from "./migrations/0009-documents.ts";
import { FloatingPreviewTokens1765497600000 } from "./migrations/0010-floating-preview-tokens.ts";
import { CaseStudyLabels1765584000000 } from "./migrations/0011-case-study-labels.ts";
import { ImageAssets1765670400000 } from "./migrations/0012-image-assets.ts";
import { ProjectsName1765756800000 } from "./migrations/0013-projects-name.ts";
import { WorkName1765843200000 } from "./migrations/0014-work-name.ts";
import { AgentDrafts1765929600000 } from "./migrations/0015-agent-drafts.ts";

// TypeORM provides the connection pool, transactions and the migration runner. Queries are explicit SQL with bound
// parameters; content shapes are validated by the site's own contracts, so no ORM entities duplicate them.
export function createDataSource(databaseUrl: string): DataSource {
  return new DataSource({ type: "postgres", url: databaseUrl, migrations: [Initial1764720000000, MagicLinks1764806400000, DatedContent1764892800000, Disciplines1764979200000, Events1765065600000, Assets1765152000000, Pages1765238400000, NewSections1765324800000, Documents1765411200000, FloatingPreviewTokens1765497600000, CaseStudyLabels1765584000000, ImageAssets1765670400000, ProjectsName1765756800000, WorkName1765843200000, AgentDrafts1765929600000], migrationsTableName: "schema_migrations", extra: { max: 5 } });
}

/** Runs pending migrations under an advisory lock so two starting instances never migrate concurrently. */
export async function migrate(dataSource: DataSource): Promise<void> {
  await dataSource.query("select pg_advisory_lock(727274)");
  try {
    await dataSource.runMigrations({ transaction: "each" });
  } finally {
    await dataSource.query("select pg_advisory_unlock(727274)");
  }
}

/** Rows from any statement. TypeORM's postgres driver returns `[rows, affectedCount]` for UPDATE/DELETE … RETURNING. */
export async function rows<Row = Record<string, any>>(db: DataSource | { query(sql: string, params?: unknown[]): Promise<any> }, sql: string, params: unknown[] = []): Promise<Row[]> {
  const result = await db.query(sql, params);
  if (Array.isArray(result) && result.length === 2 && Array.isArray(result[0]) && typeof result[1] === "number") return result[0];
  return Array.isArray(result) ? result : [];
}
