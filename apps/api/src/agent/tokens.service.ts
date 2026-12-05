import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import type { DataSource } from "typeorm";
import { DATA_SOURCE } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { rows } from "../database/database.ts";
import { sha256 } from "../auth/crypto.ts";

export const SCOPES = ["content:read", "drafts:write"] as const;
export type Scope = (typeof SCOPES)[number];
/** Who an agent request acts for: the token's owner, named by the token (revisions say "agent: <name>"). */
export type Agent = { readonly tokenId: string; readonly userId: string; readonly name: string; readonly scopes: readonly Scope[] };

const PREFIX = "pat_";
const MAX_TOKENS = 20;

/**
 * Agent tokens (D1.1): long random secrets, stored only as SHA-256 hashes, shown once. A token is not a session:
 * it works only on the MCP endpoint, can read content and write drafts, and can never publish, delete, upload or
 * change settings, tokens or sign-in.
 */
@Injectable()
export class TokensService {
  constructor(@Inject(DATA_SOURCE) private readonly db: DataSource) {}

  async list(userId: string) {
    return (await rows(this.db, `select id, name, scopes, created_at, last_used_at, revoked_at from api_tokens where user_id = $1 order by created_at desc`, [userId]))
      .map((row) => ({ id: row.id, name: row.name, scopes: row.scopes, createdAt: row.created_at, lastUsedAt: row.last_used_at, revokedAt: row.revoked_at }));
  }

  async create(userId: string, input: { name?: unknown; scopes?: unknown }) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name || name.length > 60) throw new ContractViolation("name: give the token a name of 1 to 60 characters, e.g. “Claude Code on my laptop”");
    const scopes = Array.isArray(input.scopes) ? [...new Set(input.scopes)] : [...SCOPES];
    if (scopes.length === 0 || !scopes.every((scope): scope is Scope => (SCOPES as readonly unknown[]).includes(scope))) throw new ContractViolation(`scopes: choose from ${SCOPES.join(", ")}`);
    const [{ n }] = await rows<{ n: number }>(this.db, `select count(*)::int as n from api_tokens where user_id = $1 and revoked_at is null`, [userId]);
    if (n >= MAX_TOKENS) throw new ContractViolation(`at most ${MAX_TOKENS} active tokens; revoke one first`, HttpStatus.CONFLICT);
    const token = `${PREFIX}${randomBytes(32).toString("base64url")}`;
    const [row] = await rows(this.db, `insert into api_tokens (user_id, name, token_hash, scopes) values ($1, $2, $3, $4) returning id, created_at`, [userId, name, sha256(token), scopes]);
    return { id: row.id, name, scopes, createdAt: row.created_at, token };
  }

  async revoke(userId: string, id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ContractViolation("unknown token", HttpStatus.NOT_FOUND);
    const revoked = await rows(this.db, `update api_tokens set revoked_at = coalesce(revoked_at, now()) where id = $1 and user_id = $2 returning id`, [id, userId]);
    if (!revoked.length) throw new ContractViolation("unknown token", HttpStatus.NOT_FOUND);
    return { id, revoked: true };
  }

  /** The agent behind an `Authorization: Bearer pat_…` header, or null (unknown, revoked or malformed). */
  async resolve(header: string | undefined): Promise<Agent | null> {
    const token = /^Bearer (pat_[A-Za-z0-9_-]{43})$/.exec(header ?? "")?.[1];
    if (!token) return null;
    const [row] = await rows(this.db, `update api_tokens set last_used_at = now() where token_hash = $1 and revoked_at is null returning id, user_id, name, scopes`, [sha256(token)]);
    return row ? { tokenId: row.id, userId: row.user_id, name: row.name, scopes: row.scopes } : null;
  }
}
