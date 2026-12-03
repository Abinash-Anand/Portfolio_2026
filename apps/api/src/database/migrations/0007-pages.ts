import type { MigrationInterface, QueryRunner } from "typeorm";
import { defaultPages } from "../../../../../src/app/application/upgradeContent.ts";

// Copy for the separate pages (SCHEMA_DRIVEN_ARCHITECTURE.md §7): the same defaults as the repository migration.
// Only touches databases that already have content.
export class Pages1765238400000 implements MigrationInterface {
  name = "Pages1765238400000";

  async up(db: QueryRunner): Promise<void> {
    const [{ count }] = await db.query(`select count(*)::int as count from site_sections`);
    if (count === 0) return;
    await db.query(`insert into site_sections (key, status, content) values ('pages', 'published', $1) on conflict do nothing`, [JSON.stringify(defaultPages)]);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`delete from site_sections where key = 'pages'`);
  }
}
