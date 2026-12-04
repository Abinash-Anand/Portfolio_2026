import type { MigrationInterface, QueryRunner } from "typeorm";

// Initial schema (lowLevelArchitecture.md §3, v1 simplification): each project's editorial content and each site
// section is one JSON document validated by the site's own contracts, with one draft and one published row each.
export class Initial1764720000000 implements MigrationInterface {
  name = "Initial1764720000000";

  async up(db: QueryRunner): Promise<void> {
    await db.query(`
      create table admin_users (
        id            uuid primary key default gen_random_uuid(),
        email         text not null unique check (email = lower(email)),
        created_at    timestamptz not null default now()
      );
      create table webauthn_credentials (
        id            text primary key,
        admin_user_id uuid not null references admin_users(id) on delete cascade,
        public_key    bytea not null,
        counter       bigint not null default 0,
        transports    text[] not null default '{}',
        device_name   text not null check (length(device_name) between 1 and 60),
        backed_up     boolean not null,
        created_at    timestamptz not null default now(),
        last_used_at  timestamptz
      );
      create table auth_challenges (
        id            uuid primary key default gen_random_uuid(),
        purpose       text not null check (purpose in ('register', 'authenticate')),
        challenge     text not null unique,
        expires_at    timestamptz not null
      );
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
      create table admin_sessions (
        id            uuid primary key default gen_random_uuid(),
        token_hash    char(64) not null unique,
        admin_user_id uuid not null references admin_users(id) on delete cascade,
        method        text not null check (method in ('passkey', 'email_code')),
        csrf_secret   char(64) not null,
        created_at    timestamptz not null default now(),
        last_seen_at  timestamptz not null default now(),
        expires_at    timestamptz not null,
        revoked_at    timestamptz
      );

      create table site_sections (
        key           text not null,
        status        text not null check (status in ('draft', 'published')),
        content       jsonb not null,
        version       integer not null default 1,
        updated_at    timestamptz not null default now(),
        primary key (key, status)
      );
      create table projects (
        id             uuid primary key default gen_random_uuid(),
        slug           text not null unique check (slug ~ '^[a-z0-9][a-z0-9._-]*$'),
        visible        boolean not null default false,
        sort_order     integer not null,
        repository_url text check (repository_url ~ '^https://'),
        live_url       text check (live_url ~ '^https://'),
        created_at     timestamptz not null default now(),
        updated_at     timestamptz not null default now()
      );
      create table project_versions (
        project_id    uuid not null references projects(id) on delete cascade,
        status        text not null check (status in ('draft', 'published')),
        metadata      jsonb not null,
        version       integer not null default 1,
        updated_at    timestamptz not null default now(),
        primary key (project_id, status)
      );

      create table revisions (
        id            bigserial primary key,
        entity        text not null,
        entity_key    text not null,
        action        text not null,
        before        jsonb,
        after         jsonb,
        actor_id      uuid references admin_users(id) on delete set null,
        created_at    timestamptz not null default now()
      );
      create index revisions_entity on revisions (entity, entity_key, created_at desc);
      create table publish_jobs (
        id               uuid primary key default gen_random_uuid(),
        state            text not null check (state in ('published', 'triggered', 'built', 'failed')),
        snapshot         jsonb not null,
        snapshot_hash    char(64) not null,
        error            text,
        requested_by     uuid references admin_users(id) on delete set null,
        build_fetched_at timestamptz,
        created_at       timestamptz not null default now(),
        updated_at       timestamptz not null default now()
      );
      create index publish_jobs_recent on publish_jobs (created_at desc);
    `);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query(`drop table if exists documents, assets, events, publish_jobs, revisions, project_versions, projects, site_sections, admin_sessions,
      email_codes, auth_challenges, webauthn_credentials, admin_users`);
  }
}
