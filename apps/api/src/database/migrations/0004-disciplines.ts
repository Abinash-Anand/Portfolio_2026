import type { MigrationInterface, QueryRunner } from "typeorm";
import { defaultDisciplines, defaultEvidenceLabels, suggestDisciplines, upgradeTechnologies } from "../../../../../src/app/application/upgradeContent.ts";

// Content model v2, part 2 (lowLevelArchitecture.md §20): adds the disciplines section, turns "used in" text into
// project references, adds evidence labels and first-pass discipline tags on projects. Same functions as the
// repository migration, so both paths produce identical content. Only touches databases that already have content.
export class Disciplines1764979200000 implements MigrationInterface {
  name = "Disciplines1764979200000";

  async up(db: QueryRunner): Promise<void> {
    const [{ count }] = await db.query(`select count(*)::int as count from site_sections`);
    if (count === 0) return;
    const projects: { slug: string; metadata: any }[] = await db.query(
      `select p.slug, v.metadata from projects p join project_versions v on v.project_id = p.id and v.status = 'published'`,
    );
    const technologies: { status: string; content: unknown }[] = await db.query(`select status, content from site_sections where key = 'technologies'`);
    for (const row of technologies) {
      await db.query(`update site_sections set content = $1 where key = 'technologies' and status = $2`, [JSON.stringify(upgradeTechnologies(row.content, projects)), row.status]);
    }
    const labels: { status: string; content: any }[] = await db.query(`select status, content from site_sections where key = 'labels'`);
    for (const row of labels) {
      await db.query(`update site_sections set content = $1 where key = 'labels' and status = $2`, [JSON.stringify({ evidence: defaultEvidenceLabels, ...row.content }), row.status]);
    }
    await db.query(`insert into site_sections (key, status, content) values ('disciplines', 'published', $1) on conflict do nothing`, [JSON.stringify(defaultDisciplines)]);
    const versions: { project_id: string; status: string; metadata: any }[] = await db.query(`select project_id, status, metadata from project_versions`);
    for (const version of versions) {
      if (Array.isArray(version.metadata?.disciplines)) continue;
      await db.query(`update project_versions set metadata = $1 where project_id = $2 and status = $3`, [JSON.stringify({ ...version.metadata, disciplines: suggestDisciplines(version.metadata ?? {}) }), version.project_id, version.status]);
    }
  }

  async down(): Promise<void> {
    // Forward-only content change; restore from a backup to undo.
  }
}
