import type { MigrationInterface, QueryRunner } from "typeorm";

// D.3: uploaded files can also be WebP images (resized in the owner's browser), not only the CV as a PDF.
export class ImageAssets1765670400000 implements MigrationInterface {
  name = "ImageAssets1765670400000";

  async up(db: QueryRunner): Promise<void> {
    await db.query(`
      alter table assets drop constraint if exists assets_filename_check;
      alter table assets drop constraint if exists assets_content_type_check;
      alter table assets add constraint assets_filename_check check (filename ~ '^[a-z0-9][a-z0-9._-]{0,80}\\.(pdf|webp)$');
      alter table assets add constraint assets_content_type_check check (content_type in ('application/pdf', 'image/webp'));
    `);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`
      alter table assets drop constraint if exists assets_filename_check;
      alter table assets drop constraint if exists assets_content_type_check;
      alter table assets add constraint assets_filename_check check (filename ~ '^[a-z0-9][a-z0-9._-]{0,80}\\.pdf$');
      alter table assets add constraint assets_content_type_check check (content_type = 'application/pdf');
    `);
  }
}
