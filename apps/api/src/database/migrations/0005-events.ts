import type { MigrationInterface, QueryRunner } from "typeorm";

// Events (Field log, lowLevelArchitecture.md §20.5): one validated JSON document per event, with a draft and a
// published row like site sections.
export class Events1765065600000 implements MigrationInterface {
  name = "Events1765065600000";

  async up(db: QueryRunner): Promise<void> {
    await db.query(`
      create table events (
        slug        text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
        status      text not null check (status in ('draft', 'published')),
        content     jsonb not null,
        version     integer not null default 1,
        updated_at  timestamptz not null default now(),
        primary key (slug, status)
      );
    `);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`drop table events`);
  }
}
