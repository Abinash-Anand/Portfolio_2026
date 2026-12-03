import { HttpStatus, Inject, Injectable, Logger } from "@nestjs/common";
import type { DataSource } from "typeorm";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { Config } from "../config.ts";
import { CONFIG, DATA_SOURCE, EMAIL } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import type { EmailPort } from "../mail/email.ts";
import { hmac, randomToken, safeEqual, sha256, sixDigitCode } from "./crypto.ts";
import { rows } from "../database/database.ts";

export type SessionMethod = "passkey" | "email_code";
export type AdminSession = { readonly sessionId: string; readonly userId: string; readonly csrfSecret: string; readonly method: SessionMethod; readonly expiresAt: Date };
export type IssuedSession = { readonly token: string; readonly csrf: string; readonly expiresAt: Date };

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_IDLE_MS = 12 * 60 * 60 * 1000;
const MAX_SESSIONS = 5;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const CODE_TTL_MS = 10 * 60 * 1000;
const CODE_ATTEMPTS = 5;
const MAX_PASSKEYS = 10;
const invalidCode = () => new ContractViolation("invalid or expired code", HttpStatus.UNAUTHORIZED);

/** Challenge embedded in a WebAuthn response's clientDataJSON (base64url JSON). */
function challengeOf(response: { response?: { clientDataJSON?: unknown } }): string {
  const encoded = response?.response?.clientDataJSON;
  if (typeof encoded !== "string") throw new ContractViolation("response.clientDataJSON is required");
  try {
    const challenge = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")).challenge;
    if (typeof challenge === "string" && challenge) return challenge;
  } catch {}
  throw new ContractViolation("response.clientDataJSON is malformed");
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger("Auth");
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(DATA_SOURCE) private readonly db: DataSource,
    @Inject(EMAIL) private readonly email: EmailPort,
  ) {}

  // --- Owner ---------------------------------------------------------------------------------------------------

  private async ownerId(): Promise<string> {
    const [row] = await this.db.query(
      `insert into admin_users (email) values ($1) on conflict (email) do update set email = excluded.email returning id`,
      [this.config.adminEmail],
    );
    return row.id;
  }

  async passkeyCount(): Promise<number> {
    const [row] = await this.db.query(`select count(*)::int as n from webauthn_credentials`);
    return row.n;
  }

  async status() {
    const passkeys = await this.passkeyCount();
    return { setupRequired: passkeys === 0, setupAvailable: passkeys === 0 && this.config.adminSetupToken !== null };
  }

  /** The setup token may enrol a passkey only while none exists; afterwards enrolment requires a signed-in session. */
  async assertMayRegister(setupToken: string | undefined, session: AdminSession | null): Promise<void> {
    if (session) return;
    const configured = this.config.adminSetupToken;
    if ((await this.passkeyCount()) > 0 || !configured || !setupToken || !safeEqual(setupToken, configured)) {
      throw new ContractViolation("sign in first, or use the setup token while no passkey exists", HttpStatus.FORBIDDEN);
    }
  }

  // --- Challenges ----------------------------------------------------------------------------------------------

  private async storeChallenge(purpose: "register" | "authenticate", challenge: string): Promise<void> {
    await this.db.query(`delete from auth_challenges where expires_at < now()`);
    await this.db.query(`insert into auth_challenges (purpose, challenge, expires_at) values ($1, $2, $3)`, [purpose, challenge, new Date(Date.now() + CHALLENGE_TTL_MS)]);
  }

  /** Single use: the row is deleted whether or not verification then succeeds. */
  private async consumeChallenge(purpose: "register" | "authenticate", challenge: string): Promise<string> {
    const consumed = await rows(this.db, `delete from auth_challenges where purpose = $1 and challenge = $2 and expires_at > now() returning challenge`, [purpose, challenge]);
    if (consumed.length === 0) throw new ContractViolation("challenge expired or unknown; start again", HttpStatus.UNAUTHORIZED);
    return consumed[0].challenge;
  }

  // --- Passkeys --------------------------------------------------------------------------------------------------

  async registrationOptions() {
    const userId = await this.ownerId();
    const existing = await this.db.query(`select id, transports from webauthn_credentials`);
    if (existing.length >= MAX_PASSKEYS) throw new ContractViolation(`at most ${MAX_PASSKEYS} passkeys`, HttpStatus.CONFLICT);
    const options = await generateRegistrationOptions({
      rpName: "Portfolio dashboard",
      rpID: this.config.webauthnRpId,
      userName: this.config.adminEmail,
      userID: new TextEncoder().encode(userId),
      attestationType: "none",
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
      excludeCredentials: existing.map((row: { id: string; transports: string[] }) => ({ id: row.id, transports: row.transports })),
    });
    await this.storeChallenge("register", options.challenge);
    return options;
  }

  async verifyRegistration(response: RegistrationResponseJSON, deviceName: string): Promise<{ id: string }> {
    const name = deviceName.trim();
    if (!name || name.length > 60) throw new ContractViolation("deviceName must be 1–60 characters");
    const expectedChallenge = await this.consumeChallenge("register", challengeOf(response));
    let verification;
    try {
      verification = await verifyRegistrationResponse({ response, expectedChallenge, expectedOrigin: this.config.publicSiteOrigin, expectedRPID: this.config.webauthnRpId, requireUserVerification: true });
    } catch (error) {
      throw new ContractViolation(`passkey not accepted: ${error instanceof Error ? error.message : "verification failed"}`, HttpStatus.UNAUTHORIZED);
    }
    if (!verification.verified) throw new ContractViolation("passkey not accepted", HttpStatus.UNAUTHORIZED);
    const { credential, credentialBackedUp } = verification.registrationInfo;
    await this.db.query(
      `insert into webauthn_credentials (id, admin_user_id, public_key, counter, transports, device_name, backed_up) values ($1, $2, $3, $4, $5, $6, $7)`,
      [credential.id, await this.ownerId(), Buffer.from(credential.publicKey), credential.counter, credential.transports ?? [], name, credentialBackedUp],
    );
    return { id: credential.id };
  }

  async authenticationOptions() {
    const options = await generateAuthenticationOptions({ rpID: this.config.webauthnRpId, userVerification: "required" });
    await this.storeChallenge("authenticate", options.challenge);
    return options;
  }

  async verifyAuthentication(response: AuthenticationResponseJSON): Promise<IssuedSession> {
    const expectedChallenge = await this.consumeChallenge("authenticate", challengeOf(response));
    const [stored] = await this.db.query(`select id, admin_user_id, public_key, counter, transports, device_name from webauthn_credentials where id = $1`, [String(response?.id ?? "")]);
    if (!stored) throw new ContractViolation("unknown passkey", HttpStatus.UNAUTHORIZED);
    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response, expectedChallenge, expectedOrigin: this.config.publicSiteOrigin, expectedRPID: this.config.webauthnRpId, requireUserVerification: true,
        credential: { id: stored.id, publicKey: new Uint8Array(stored.public_key), counter: Number(stored.counter), transports: stored.transports },
      });
    } catch (error) {
      throw new ContractViolation(`passkey not accepted: ${error instanceof Error ? error.message : "verification failed"}`, HttpStatus.UNAUTHORIZED);
    }
    const newCounter = verification.authenticationInfo.newCounter;
    // Synced passkeys report 0 forever; a counter that once moved must keep increasing (cloned-authenticator check).
    if (!verification.verified || ((newCounter > 0 || Number(stored.counter) > 0) && newCounter <= Number(stored.counter))) {
      throw new ContractViolation("passkey not accepted", HttpStatus.UNAUTHORIZED);
    }
    await this.db.query(`update webauthn_credentials set counter = $2, last_used_at = now() where id = $1`, [stored.id, newCounter]);
    const session = await this.createSession(stored.admin_user_id, "passkey");
    this.notify(`Passkey "${stored.device_name}"`);
    return session;
  }

  async listPasskeys() {
    return (await this.db.query(`select id, device_name, backed_up, created_at, last_used_at from webauthn_credentials order by created_at`))
      .map((row: Record<string, unknown>) => ({ id: row.id, deviceName: row.device_name, synced: row.backed_up, createdAt: row.created_at, lastUsedAt: row.last_used_at }));
  }

  async deletePasskey(id: string): Promise<void> {
    if ((await this.passkeyCount()) <= 1) throw new ContractViolation("cannot delete your last passkey", HttpStatus.CONFLICT);
    const deleted = await rows(this.db, `delete from webauthn_credentials where id = $1 returning id`, [id]);
    if (deleted.length === 0) throw new ContractViolation("unknown passkey", HttpStatus.NOT_FOUND);
  }

  // --- Email codes ------------------------------------------------------------------------------------------------

  /** Same response whether or not the email matches, so the endpoint never reveals the owner's address. */
  async requestEmailCode(email: string): Promise<void> {
    if (!safeEqual(email.trim().toLowerCase(), this.config.adminEmail)) return;
    const userId = await this.ownerId();
    const [recent] = await this.db.query(
      `select count(*) filter (where created_at > now() - interval '15 minutes')::int as quarter, count(*) filter (where created_at > now() - interval '1 day')::int as day from email_codes where admin_user_id = $1`,
      [userId],
    );
    if (recent.quarter >= 3 || recent.day >= 10) { this.logger.warn("email code request throttled"); return; }
    const code = sixDigitCode();
    await this.db.query(`update email_codes set consumed_at = now() where admin_user_id = $1 and consumed_at is null`, [userId]);
    await this.db.query(`insert into email_codes (admin_user_id, code_hash, expires_at) values ($1, $2, $3)`, [userId, hmac(this.config.emailCodePepper, code), new Date(Date.now() + CODE_TTL_MS)]);
    try {
      await this.email.send({ to: this.config.adminEmail, subject: `Your dashboard sign-in code: ${code}`, text: `Your sign-in code is ${code}. It expires in 10 minutes and works once.\n\nIf you did not ask for it, ignore this email; nobody can sign in without it.` });
    } catch (error) {
      this.logger.error(`sign-in code email failed: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  }

  async verifyEmailCode(email: string, code: string): Promise<IssuedSession> {
    if (!safeEqual(email.trim().toLowerCase(), this.config.adminEmail) || !/^\d{6}$/.test(code)) throw invalidCode();
    const userId = await this.ownerId();
    const [row] = await this.db.query(
      `select id, code_hash, attempts from email_codes where admin_user_id = $1 and consumed_at is null and expires_at > now() order by created_at desc limit 1`,
      [userId],
    );
    if (!row || row.attempts >= CODE_ATTEMPTS) throw invalidCode();
    if (!safeEqual(row.code_hash, hmac(this.config.emailCodePepper, code))) {
      await this.db.query(`update email_codes set attempts = attempts + 1 where id = $1`, [row.id]);
      throw invalidCode();
    }
    const consumed = await rows(this.db, `update email_codes set consumed_at = now() where id = $1 and consumed_at is null returning id`, [row.id]);
    if (consumed.length === 0) throw invalidCode();
    const session = await this.createSession(userId, "email_code");
    this.notify("Email code");
    return session;
  }

  // --- Sessions ----------------------------------------------------------------------------------------------------

  /** Signs the owner in right after enrolling the first passkey with the setup token. */
  async sessionAfterSetup(): Promise<IssuedSession> {
    return this.createSession(await this.ownerId(), "passkey");
  }

  async createSession(userId: string, method: SessionMethod): Promise<IssuedSession> {
    const token = randomToken();
    const csrf = randomToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.db.query(`insert into admin_sessions (token_hash, admin_user_id, method, csrf_secret, expires_at) values ($1, $2, $3, $4, $5)`, [sha256(token), userId, method, csrf, expiresAt]);
    await this.db.query(
      `update admin_sessions set revoked_at = now() where id in (
         select id from admin_sessions where admin_user_id = $1 and revoked_at is null and expires_at > now() order by created_at desc offset $2)`,
      [userId, MAX_SESSIONS],
    );
    return { token, csrf, expiresAt };
  }

  async resolveSession(token: string | undefined): Promise<AdminSession | null> {
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    const [row] = await this.db.query(
      `select id, admin_user_id, csrf_secret, method, expires_at, last_seen_at from admin_sessions where token_hash = $1 and revoked_at is null and expires_at > now()`,
      [sha256(token)],
    );
    if (!row || Date.now() - new Date(row.last_seen_at).getTime() > SESSION_IDLE_MS) return null;
    await this.db.query(`update admin_sessions set last_seen_at = now() where id = $1 and last_seen_at < now() - interval '1 minute'`, [row.id]);
    return { sessionId: row.id, userId: row.admin_user_id, csrfSecret: row.csrf_secret, method: row.method, expiresAt: new Date(row.expires_at) };
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.db.query(`update admin_sessions set revoked_at = now() where id = $1`, [sessionId]);
  }

  /** Best-effort "new sign-in" email; never blocks or fails the sign-in. */
  private notify(method: string): void {
    void this.email.send({ to: this.config.adminEmail, subject: "New sign-in to your portfolio dashboard", text: `${method} sign-in at ${new Date().toISOString()}.\n\nIf this was not you, sign in, delete unknown passkeys, and sign out other sessions.` })
      .catch((error: unknown) => this.logger.warn(`sign-in notification failed: ${error instanceof Error ? error.message : "unknown error"}`));
  }
}
