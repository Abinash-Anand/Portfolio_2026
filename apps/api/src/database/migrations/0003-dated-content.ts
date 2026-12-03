import type { MigrationInterface, QueryRunner } from "typeorm";
import { defaultMonths, upgradeEducation, upgradeExperience } from "../../../../../src/app/application/upgradeContent.ts";

// Content model v2 (lowLevelArchitecture.md §20): stored experience and education sections move from text periods to
// dates, and the labels section gains `present` and `months`. Uses the same upgrade function as the repository
// migration and the import endpoint, so every path produces identical content.
export class DatedContent1764892800000 implements MigrationInterface {
  name = "DatedContent1764892800000";

  async up(db: QueryRunner): Promise<void> {
    const sections: { key: string; status: string; content: any }[] = await db.query(`select key, status, content from site_sections where key in ('experience', 'education', 'labels')`);
    for (const section of sections) {
      const content = section.key === "experience" ? upgradeExperience(section.content)
        : section.key === "education" ? upgradeEducation(section.content)
        : { present: "Now", months: defaultMonths, ...section.content };
      await db.query(`update site_sections set content = $1 where key = $2 and status = $3`, [JSON.stringify(content), section.key, section.status]);
    }
  }

  async down(): Promise<void> {
    // Dates cannot be turned back into the exact authored text without loss; restore from a backup instead.
  }
}
