import type { MigrationInterface, QueryRunner } from "typeorm";

// Presentation documents (lowLevelArchitecture.md §12.5): theme, site and pages, each a draft/published pair like site
// sections. A document without a row uses the repository's config/ default.
export class Documents1765411200000 implements MigrationInterface {
  name = "Documents1765411200000";

  async up(db: QueryRunner): Promise<void> {
    await db.query(`
      create table documents (
        key        text not null check (key ~ '^(theme|site|page:[a-z][a-z0-9-]{0,40})$'),
        status     text not null check (status in ('draft', 'published')),
        content    jsonb not null,
        version    integer not null default 1,
        updated_at timestamptz not null default now(),
        primary key (key, status)
      );
    `);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`drop table documents`);
  }
}
