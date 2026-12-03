import type { MigrationInterface, QueryRunner } from "typeorm";

// Sign-in backup changes from 6-digit email codes to single-use magic links (lowLevelArchitecture.md §6.3). Sessions
// created by the old method are revoked rather than relabelled.
export class MagicLinks1764806400000 implements MigrationInterface {
  name = "MagicLinks1764806400000";

  async up(db: QueryRunner): Promise<void> {
    await db.query(`
      create table magic_links (
        id            uuid primary key default gen_random_uuid(),
        admin_user_id uuid not null references admin_users(id) on delete cascade,
        token_hash    char(64) not null unique,
        expires_at    timestamptz not null,
        consumed_at   timestamptz,
        created_at    timestamptz not null default now()
      );
      create index magic_links_user on magic_links (admin_user_id, created_at desc);
      drop table email_codes;
      delete from admin_sessions where method = 'email_code';
      alter table admin_sessions drop constraint admin_sessions_method_check;
      alter table admin_sessions add constraint admin_sessions_method_check check (method in ('passkey', 'magic_link'));
    `);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`
      delete from admin_sessions where method = 'magic_link';
      alter table admin_sessions drop constraint admin_sessions_method_check;
      alter table admin_sessions add constraint admin_sessions_method_check check (method in ('passkey', 'email_code'));
      create table email_codes (
        id            uuid primary key default gen_random_uuid(),
        admin_user_id uuid not null references admin_users(id) on delete cascade,
        code_hash     char(64) not null,
        attempts      smallint not null default 0,
        expires_at    timestamptz not null,
        consumed_at   timestamptz,
        created_at    timestamptz not null default now()
      );
      create index email_codes_user on email_codes (admin_user_id, created_at desc);
      drop table magic_links;
    `);
  }
}
