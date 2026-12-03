import type { MigrationInterface, QueryRunner } from "typeorm";

// Uploaded files (lowLevelArchitecture.md §20.5): the CV as a PDF, at most 5 MB, stored in PostgreSQL.
export class Assets1765152000000 implements MigrationInterface {
  name = "Assets1765152000000";

  async up(db: QueryRunner): Promise<void> {
    await db.query(`
      create table assets (
        id           uuid primary key default gen_random_uuid(),
        filename     text not null check (filename ~ '^[a-z0-9][a-z0-9._-]{0,80}\\.pdf$'),
        content_type text not null check (content_type = 'application/pdf'),
        bytes        bytea not null,
        size         integer not null check (size > 0 and size <= 5242880),
        sha256       char(64) not null,
        created_at   timestamptz not null default now()
      );
    `);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`drop table assets`);
  }
}
