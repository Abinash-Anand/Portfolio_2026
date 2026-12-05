import type { MigrationInterface, QueryRunner } from "typeorm";
import { defaultSectionLabels } from "../../../../../src/app/application/upgradeContent.ts";

// E.4 and E.6 add the case-study and event page labels (`labels.caseStudy`, `labels.event`). Supply the defaults to
// existing published and draft label documents, keeping every value the owner already edited.
export class CaseStudyLabels1765584000000 implements MigrationInterface {
  name = "CaseStudyLabels1765584000000";

  async up(db: QueryRunner): Promise<void> {
    const rows: { status: string; content: Record<string, any> }[] = await db.query(`select status, content from site_sections where key = 'labels'`);
    for (const row of rows) {
      const content = {
        ...row.content,
        caseStudy: { ...defaultSectionLabels.caseStudy, ...row.content.caseStudy },
        event: { ...defaultSectionLabels.event, ...row.content.event },
      };
      await db.query(`update site_sections set content = $1 where key = 'labels' and status = $2`, [JSON.stringify(content), row.status]);
    }
  }

  async down(): Promise<void> {
    // Forward-only defaults; the labels may have been edited after this migration.
  }
}
