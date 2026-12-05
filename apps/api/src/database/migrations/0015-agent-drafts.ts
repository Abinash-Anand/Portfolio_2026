import type { MigrationInterface, QueryRunner } from "typeorm";

// AI drafts (dashboardTaskList.md D1.1–D1.3). Agent tokens are separate from sign-in: a token reaches only the MCP
// endpoint and only reads content or writes drafts. Draft notes keep who drafted a part and the sources it named;
// they never enter a published snapshot and are cleared on publish or discard. Revisions name the agent.
export class AgentDrafts1765929600000 implements MigrationInterface {
  name = "AgentDrafts1765929600000";

  async up(db: QueryRunner): Promise<void> {
    await db.query(`
      create table api_tokens (
        id            uuid primary key default gen_random_uuid(),
        user_id       uuid not null references admin_users(id) on delete cascade,
        name          text not null check (length(name) between 1 and 60),
        token_hash    char(64) not null unique,
        scopes        text[] not null check (scopes <@ array['content:read', 'drafts:write']::text[] and cardinality(scopes) > 0),
        created_at    timestamptz not null default now(),
        last_used_at  timestamptz,
        revoked_at    timestamptz
      );
      create table draft_notes (
        entity      text not null check (entity in ('project', 'event', 'section')),
        entity_key  text not null,
        agent       text not null,
        summary     text,
        sources     jsonb not null,
        updated_at  timestamptz not null default now(),
        primary key (entity, entity_key)
      );
      alter table revisions add column actor_label text;
    `);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`alter table revisions drop column actor_label; drop table draft_notes; drop table api_tokens;`);
  }
}
