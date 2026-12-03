import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { createApp } from "../src/main.ts";
import type { EmailPort } from "../src/mail/email.ts";
import { Browser, ORIGIN, resetDatabase, testConfig } from "./helpers.ts";
import { SoftwarePasskey } from "./authenticator.ts";

const sent: { to: string; subject: string; text: string }[] = [];
const email: EmailPort = { async send(message) { sent.push(message); } };
let url: string;
let close: () => Promise<void>;
let query: (sql: string, params?: unknown[]) => Promise<any>;

before(async () => {
  await resetDatabase();
  const created = await createApp(testConfig(), { logger: false, email, throttle: false });
  await created.app.listen(0, "127.0.0.1");
  url = `http://127.0.0.1:${(created.app.getHttpServer().address() as { port: number }).port}/api`;
  close = created.close;
  query = (sql, params) => created.dataSource.query(sql, params);
});
after(async () => { await close(); });
// The 3-per-15-minutes link limit is real; each test starts with a clean link history.
beforeEach(async () => { sent.length = 0; await query("delete from magic_links"); });

const linkFrom = () => /https?:\/\/\S+#\/link\?token=([a-f0-9]{64})/.exec([...sent].reverse().find((message) => /sign-in link/.test(message.subject))?.text ?? "");

async function signInByLink(browser = new Browser(url)) {
  await browser.request("POST", "/auth/magic-link/request", { email: "owner@test-owner.dev" });
  const verified = await browser.request("POST", "/auth/magic-link/verify", { token: linkFrom()?.[1] });
  assert.equal(verified.status, 200, JSON.stringify(verified.body));
  return browser;
}

async function enrol(passkey: SoftwarePasskey, browser: Browser, deviceName = "Laptop") {
  const options = await browser.request("POST", "/auth/passkeys/register/options", {});
  assert.equal(options.status, 200, JSON.stringify(options.body));
  return browser.request("POST", "/auth/passkeys/register/verify", { response: passkey.register(options.body), deviceName });
}

async function signIn(passkey: SoftwarePasskey, browser = new Browser(url), overrides = {}) {
  const options = await browser.request("POST", "/auth/passkeys/login/options", {});
  return { browser, result: await browser.request("POST", "/auth/passkeys/login/verify", { response: passkey.authenticate(options.body, overrides) }) };
}

test("first passkey: a magic-link session enrols it; without a session nobody can", async () => {
  assert.deepEqual((await new Browser(url).request("GET", "/auth/status")).body, { passkeys: false, signedIn: false });
  const outsider = new Browser(url);
  assert.equal((await outsider.request("POST", "/auth/passkeys/register/options", {})).status, 401);
  assert.equal((await outsider.request("POST", "/auth/passkeys/register/options", {}, { "x-setup-token": "s".repeat(40) })).status, 401, "no setup token path any more");
  const owner = await signInByLink();
  assert.equal((await owner.request("GET", "/auth/me")).body.method, "magic_link");
  const enrolled = await enrol(new SoftwarePasskey("localhost", ORIGIN), owner);
  assert.equal(enrolled.status, 200, JSON.stringify(enrolled.body));
  assert.equal((await owner.request("GET", "/auth/me")).body.passkeys.length, 1);
  assert.deepEqual((await new Browser(url).request("GET", "/auth/status")).body, { passkeys: true, signedIn: false });
  assert.equal((await owner.request("GET", "/auth/status")).body.signedIn, true);
});

test("passkey sign-in works, and rejects wrong origin, replayed challenges, unknown keys and cloned counters", async () => {
  const passkey = new SoftwarePasskey("localhost", ORIGIN);
  assert.equal((await enrol(passkey, await signInByLink(), "Phone")).status, 200);

  const { browser, result } = await signIn(passkey);
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.ok(browser.hasSession());
  assert.equal((await browser.request("GET", "/auth/me")).body.method, "passkey");
  assert.ok(sent.some((message) => /New sign-in/.test(message.subject)), "sign-in notification sent");

  const wrongOrigin = await signIn(passkey, new Browser(url), { origin: "https://evil.example" });
  assert.equal(wrongOrigin.result.status, 401);
  const replay = new Browser(url);
  const replayOptions = await replay.request("POST", "/auth/passkeys/login/options", {});
  const response = passkey.authenticate(replayOptions.body);
  assert.equal((await replay.request("POST", "/auth/passkeys/login/verify", { response })).status, 200);
  assert.equal((await replay.request("POST", "/auth/passkeys/login/verify", { response })).status, 401, "a challenge works once");
  assert.equal((await signIn(new SoftwarePasskey("localhost", ORIGIN))).result.status, 401, "unknown credential");
  assert.equal((await signIn(passkey, new Browser(url), { counter: 1 })).result.status, 401, "counter went backwards");
  assert.equal((await signIn(new SoftwarePasskey("localhost", ORIGIN, false))).result.status, 401);
  assert.equal((await new Browser(url).request("POST", "/auth/passkeys/login/options", {}, { origin: "https://evil.example" })).status, 403, "cross-origin sign-in attempt refused");
});

test("magic links are rate limited per owner without revealing it", async () => {
  const browser = new Browser(url);
  for (let request = 0; request < 6; request++) assert.equal((await browser.request("POST", "/auth/magic-link/request", { email: "owner@test-owner.dev" })).status, 202);
  assert.equal(sent.filter((message) => /sign-in link/.test(message.subject)).length, 5, "the sixth link within 15 minutes is not sent");
});

test("magic link: never reveals the owner's address, points at the Continue page, works once, expires; requests cannot cancel a sent link; using one cancels the rest", async () => {
  const browser = new Browser(url);
  const stranger = await browser.request("POST", "/auth/magic-link/request", { email: "someone@else.dev" });
  assert.equal(stranger.status, 202);
  assert.equal(sent.length, 0);
  const owner = await browser.request("POST", "/auth/magic-link/request", { email: "OWNER@test-owner.dev" });
  assert.deepEqual(owner.body, stranger.body, "same response for any address");
  const link = linkFrom();
  assert.ok(link, "the email contains a dashboard link");
  assert.ok(link[0].startsWith(`${ORIGIN}/admin/#/link?token=`), "the link opens the dashboard's Continue page, never an API URL that signs in on GET");
  const stored = await query("select token_hash from magic_links");
  assert.ok(stored.every((row: { token_hash: string }) => row.token_hash !== link[1]), "only a keyed hash of the token is stored");

  for (const token of ["", "nope", "a".repeat(64), link[1].toUpperCase()]) {
    assert.equal((await new Browser(url).request("POST", "/auth/magic-link/verify", { token })).status, 401, `refuses ${token.slice(0, 8)}…`);
  }
  assert.equal((await browser.request("POST", "/auth/magic-link/verify", { token: link[1] })).status, 200);
  assert.equal((await new Browser(url).request("POST", "/auth/magic-link/verify", { token: link[1] })).status, 401, "a link works once");

  sent.length = 0;
  await browser.request("POST", "/auth/magic-link/request", { email: "owner@test-owner.dev" });
  const first = linkFrom()![1];
  await new Browser(url).request("POST", "/auth/magic-link/request", { email: "owner@test-owner.dev" });   // someone else asks too
  const second = linkFrom()![1];
  await browser.request("POST", "/auth/magic-link/request", { email: "owner@test-owner.dev" });
  const third = linkFrom()![1];
  assert.equal((await new Browser(url).request("POST", "/auth/magic-link/verify", { token: first })).status, 200, "a later request does not cancel a link already sent");
  assert.equal((await new Browser(url).request("POST", "/auth/magic-link/verify", { token: second })).status, 401, "using one link cancels the other unused ones");
  await query("update magic_links set consumed_at = null where token_hash <> ''");
  await query("update magic_links set expires_at = now() - interval '1 second'");
  assert.equal((await new Browser(url).request("POST", "/auth/magic-link/verify", { token: third })).status, 401, "expired");

  sent.length = 0;
  await browser.request("POST", "/auth/magic-link/request", { email: "owner@test-owner.dev" });
  const beforeChange = linkFrom()![1];
  await query("update admin_users set email = 'previous@test-owner.dev'");
  assert.equal((await new Browser(url).request("POST", "/auth/magic-link/verify", { token: beforeChange })).status, 401, "a link for an address that is no longer ADMIN_EMAIL is dead");
  await query("update admin_users set email = 'owner@test-owner.dev'");
});

test("sessions: CSRF and Origin are required for writes; logout revokes; cookies are HttpOnly where it matters", async () => {
  const browser = new Browser(url);
  await browser.request("POST", "/auth/magic-link/request", { email: "owner@test-owner.dev" });
  const verify = await browser.request("POST", "/auth/magic-link/verify", { token: linkFrom()?.[1] });
  const cookies = verify.headers.getSetCookie();
  assert.ok(cookies.some((line) => /^session=.*HttpOnly.*SameSite=Lax/i.test(line)));
  assert.ok(cookies.some((line) => /^csrf=/.test(line) && !/HttpOnly/i.test(line)));
  assert.equal((await browser.request("POST", "/auth/logout", undefined, { "x-csrf-token": "wrong" })).status, 403);
  assert.equal((await browser.request("POST", "/auth/logout", undefined, { origin: "https://evil.example" })).status, 403);
  assert.equal((await browser.request("GET", "/auth/me")).status, 200, "still signed in after refused writes");
  assert.equal((await browser.request("POST", "/auth/logout")).status, 200);
  assert.equal((await browser.request("GET", "/auth/me")).status, 401);
  assert.equal((await new Browser(url).request("GET", "/auth/me")).status, 401);
});

test("the last passkey cannot be deleted", async () => {
  const browser = await signInByLink();
  const passkeys = (await browser.request("GET", "/auth/me")).body.passkeys;
  assert.equal(passkeys.length, 2);
  assert.equal((await browser.request("DELETE", `/auth/passkeys/${encodeURIComponent(passkeys[0].id)}`)).status, 200);
  assert.equal((await browser.request("DELETE", `/auth/passkeys/${encodeURIComponent(passkeys[1].id)}`)).status, 409);
});
