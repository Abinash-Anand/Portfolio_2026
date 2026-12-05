import type { MigrationInterface, QueryRunner } from "typeorm";

// The owner asked for the original site back (fixTaskList.md): its navbar says "Work". Undo migration 0013, which
// renamed that default to "Projects"; other wording the owner chose is kept. The site changes on the next publish.
export class WorkName1765843200000 implements MigrationInterface {
  name = "WorkName1765843200000";

  async up(db: QueryRunner): Promise<void> {
    const navigation: { status: string; content: Record<string, any> }[] = await db.query(`select status, content from site_sections where key = 'navigation'`);
    for (const row of navigation) {
      const links = (row.content.links ?? []).map((link: { section: string; label: string }) => (link.section === "work" && link.label === "Projects" ? { ...link, label: "Work" } : link));
      await db.query(`update site_sections set content = $1 where key = 'navigation' and status = $2`, [JSON.stringify({ ...row.content, links }), row.status]);
    }
    const pages: { status: string; content: Record<string, any> }[] = await db.query(`select status, content from site_sections where key = 'pages'`);
    for (const row of pages) {
      if (row.content.projects?.eyebrow !== "Projects") continue;
      await db.query(`update site_sections set content = $1 where key = 'pages' and status = $2`, [JSON.stringify({ ...row.content, projects: { ...row.content.projects, eyebrow: "Work" } }), row.status]);
    }
  }

  async down(): Promise<void> {
    // Forward-only: the names may have been edited after this migration.
  }
}
