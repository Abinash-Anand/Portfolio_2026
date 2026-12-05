import type { MigrationInterface, QueryRunner } from "typeorm";
import { defaultPreviewShadow, defaultSectionLabels } from "../../../../../src/app/application/upgradeContent.ts";

// E.2 adds a repository-backed preview action label and a theme shadow token. Preserve every owner-edited value while
// supplying only the new defaults to existing published and draft JSON documents.
export class FloatingPreviewTokens1765497600000 implements MigrationInterface {
  name = "FloatingPreviewTokens1765497600000";

  async up(db: QueryRunner): Promise<void> {
    const labels: { status: string; content: Record<string, any> }[] = await db.query(`select status, content from site_sections where key = 'labels'`);
    for (const row of labels) {
      const content = { ...row.content, overlay: { ...defaultSectionLabels.overlay, ...row.content.overlay } };
      await db.query(`update site_sections set content = $1 where key = 'labels' and status = $2`, [JSON.stringify(content), row.status]);
    }
    const themes: { status: string; content: Record<string, any> }[] = await db.query(`select status, content from documents where key = 'theme'`);
    for (const row of themes) {
      if (row.content.shadow?.preview) continue;
      await db.query(`update documents set content = $1 where key = 'theme' and status = $2`, [JSON.stringify({ ...row.content, shadow: { ...row.content.shadow, preview: defaultPreviewShadow } }), row.status]);
    }
  }

  async down(): Promise<void> {
    // Forward-only defaults; existing tokens may have been edited after this migration.
  }
}
