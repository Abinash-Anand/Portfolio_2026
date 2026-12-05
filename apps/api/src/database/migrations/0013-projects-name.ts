import type { MigrationInterface, QueryRunner } from "typeorm";

// F.1: one name per page. The navbar item for the projects page and that page's eyebrow said "Work" while the page,
// its title and the footer say "Projects". Rename only the untouched default "Work"; any other wording the owner
// chose is kept. Applies to draft and published documents; the site changes on the next publish.
export class ProjectsName1765756800000 implements MigrationInterface {
  name = "ProjectsName1765756800000";

  async up(db: QueryRunner): Promise<void> {
    const navigation: { status: string; content: Record<string, any> }[] = await db.query(`select status, content from site_sections where key = 'navigation'`);
    for (const row of navigation) {
      const links = (row.content.links ?? []).map((link: { section: string; label: string }) => (link.section === "work" && link.label === "Work" ? { ...link, label: "Projects" } : link));
      await db.query(`update site_sections set content = $1 where key = 'navigation' and status = $2`, [JSON.stringify({ ...row.content, links }), row.status]);
    }
    const pages: { status: string; content: Record<string, any> }[] = await db.query(`select status, content from site_sections where key = 'pages'`);
    for (const row of pages) {
      if (row.content.projects?.eyebrow !== "Work") continue;
      const content = { ...row.content, projects: { ...row.content.projects, eyebrow: "Projects" } };
      await db.query(`update site_sections set content = $1 where key = 'pages' and status = $2`, [JSON.stringify(content), row.status]);
    }
  }

  async down(): Promise<void> {
    // Forward-only: the names may have been edited after this migration.
  }
}
