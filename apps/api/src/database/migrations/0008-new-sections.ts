import type { MigrationInterface, QueryRunner } from "typeorm";
import { defaultPages, defaultSectionHeadings, defaultSectionLabels } from "../../../../../src/app/application/upgradeContent.ts";

// Headings and labels for "How I engineer" and the Field log (SCHEMA_DRIVEN_ARCHITECTURE.md §8): the same defaults as
// the repository migration; existing values win. Only touches databases that already have content.
export class NewSections1765324800000 implements MigrationInterface {
  name = "NewSections1765324800000";

  async up(db: QueryRunner): Promise<void> {
    for (const [key, defaults] of [["sections", defaultSectionHeadings], ["labels", defaultSectionLabels], ["pages", { events: defaultPages.events }]] as const) {
      const rows: { status: string; content: Record<string, unknown> }[] = await db.query(`select status, content from site_sections where key = $1`, [key]);
      for (const row of rows) await db.query(`update site_sections set content = $1 where key = $2 and status = $3`, [JSON.stringify({ ...defaults, ...row.content }), key, row.status]);
    }
  }

  async down(): Promise<void> {
    // Forward-only content change; restore from a backup to undo.
  }
}
