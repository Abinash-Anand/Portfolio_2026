import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { createApp } from "../src/main.ts";
import type { EmailPort } from "../src/mail/email.ts";
import { Browser, ORIGIN, resetDatabase, testConfig } from "./helpers.ts";
import { SoftwarePasskey } from "./authenticator.ts";

const SETUP = "s".repeat(40);
const sent: { to: string; subject: string; text: string }[] = [];
const email: EmailPort = { async send(message) { sent.push(message); } };
let url: string;
let close: () => Promise<void>;
let clearCodes: () => Promise<unknown>;

before(async () => {
  await resetDatabase();
  const created = await createApp(testConfig(), { logger: false, email, throttle: false });
  await created.app.listen(0, "127.0.0.1");
  url = `http://127.0.0.1:${(created.app.getHttpServer().address() as { port: number }).port}/api`;
  close = created.close;
  clearCodes = () => created.dataSource.query("delete from email_codes");
});
after(async () => { await close(); });
// The 3-per-15-minutes code limit is real; each test starts with a clean code history.
beforeEach(async () => { sent.length = 0; await clearCodes(); });

const codeFrom = () => /(\d{6})/.exec(sent.find((message) => /sign-in code/.test(message.subject))?.text ?? "")?.[1];

async function enrolWithSetup(passkey: SoftwarePasskey, browser = new Browser(url)) {
  const options = await browser.request("POST", "/auth/passkeys/register/options", {}, { "x-setup-token": SETUP });
  assert.equal(options.status, 200, JSON.stringify(options.body));
  return browser.request("POST", "/auth/passkeys/register/verify", { response: passkey.register(options.body), deviceName: "Laptop" }, { "x-setup-token": SETUP });
}

async function signIn(passkey: SoftwarePasskey, browser = new Browser(url), overrides = {}) {
  const options = await browser.request("POST", "/auth/passkeys/login/options", {});
  return { browser, result: await browser.request("POST", "/auth/passkeys/login/verify", { response: passkey.authenticate(options.body, overrides) }) };
}

test("setup: only the setup token enrols the first passkey, which signs the owner in; then setup closes", async () => {
  assert.deepEqual((await new Browser(url).request("GET", "/auth/status")).body, { setupRequired: true, setupAvailable: true, signedIn: false });
  const outsider = new Browser(url);
  assert.equal((await outsider.request("POST", "/auth/passkeys/register/options", {}, { "x-setup-token": "x".repeat(40) })).status, 403);
  assert.equal((await outsider.request("POST", "/auth/passkeys/register/options", {})).status, 403);
  const owner = new Browser(url);
  const enrolled = await enrolWithSetup(new SoftwarePasskey("localhost", ORIGIN), owner);
  assert.equal(enrolled.status, 200, JSON.stringify(enrolled.body));
  assert.ok(owner.hasSession(), "enrolment signs the owner in");
  assert.equal((await owner.request("GET", "/auth/me")).body.passkeys.length, 1);
  assert.deepEqual((await new Browser(url).request("GET", "/auth/status")).body, { setupRequired: false, setupAvailable: false, signedIn: false });
  assert.equal((await owner.request("GET", "/auth/status")).body.signedIn, true);
  assert.equal((await new Browser(url).request("POST", "/auth/passkeys/register/options", {}, { "x-setup-token": SETUP })).status, 403, "setup token is dead once a passkey exists");
});

test("passkey sign-in works, and rejects wrong origin, replayed challenges, unknown keys and cloned counters", async () => {
  const passkey = new SoftwarePasskey("localhost", ORIGIN);
  const owner = new Browser(url);
  assert.equal((await owner.request("POST", "/auth/passkeys/register/options", {})).status, 403, "enrolment needs a session once setup is closed");
  // Enrol a second passkey from a signed-in session (the first test's owner is gone; sign in by email code first).
  await owner.request("POST", "/auth/email-code/request", { email: "owner@test-owner.dev" });
  assert.equal((await owner.request("POST", "/auth/email-code/verify", { email: "owner@test-owner.dev", code: codeFrom() })).status, 200);
  const options = await owner.request("POST", "/auth/passkeys/register/options", {});
  assert.equal((await owner.request("POST", "/auth/passkeys/register/verify", { response: passkey.register(options.body), deviceName: "Phone" })).status, 200);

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

test("email codes are rate limited per owner without revealing it", async () => {
  const browser = new Browser(url);
  for (let request = 0; request < 4; request++) assert.equal((await browser.request("POST", "/auth/email-code/request", { email: "owner@test-owner.dev" })).status, 202);
  assert.equal(sent.filter((message) => /sign-in code/.test(message.subject)).length, 3, "the fourth code within 15 minutes is not sent");
});

test("email code: never reveals the owner's address, works once, expires after five wrong attempts", async () => {
  const browser = new Browser(url);
  const stranger = await browser.request("POST", "/auth/email-code/request", { email: "someone@else.dev" });
  assert.equal(stranger.status, 202);
  assert.equal(sent.length, 0);
  const owner = await browser.request("POST", "/auth/email-code/request", { email: "OWNER@test-owner.dev" });
  assert.deepEqual(owner.body, stranger.body, "same response for any address");
  const code = codeFrom();
  assert.match(code ?? "", /^\d{6}$/);
  for (let attempt = 0; attempt < 5; attempt++) {
    const wrong = String((Number(code) + 1 + attempt) % 1_000_000).padStart(6, "0");
    assert.equal((await browser.request("POST", "/auth/email-code/verify", { email: "owner@test-owner.dev", code: wrong })).status, 401);
  }
  assert.equal((await browser.request("POST", "/auth/email-code/verify", { email: "owner@test-owner.dev", code })).status, 401, "locked after five wrong attempts");
  sent.length = 0;
  await browser.request("POST", "/auth/email-code/request", { email: "owner@test-owner.dev" });
  const fresh = codeFrom();
  assert.equal((await browser.request("POST", "/auth/email-code/verify", { email: "owner@test-owner.dev", code: fresh })).status, 200);
  assert.equal((await browser.request("GET", "/auth/me")).body.method, "email_code");
  assert.equal((await new Browser(url).request("POST", "/auth/email-code/verify", { email: "owner@test-owner.dev", code: fresh })).status, 401, "a code works once");
});

test("sessions: CSRF and Origin are required for writes; logout revokes; cookies are HttpOnly where it matters", async () => {
  const browser = new Browser(url);
  await browser.request("POST", "/auth/email-code/request", { email: "owner@test-owner.dev" });
  const verify = await browser.request("POST", "/auth/email-code/verify", { email: "owner@test-owner.dev", code: codeFrom() });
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
  const browser = new Browser(url);
  await browser.request("POST", "/auth/email-code/request", { email: "owner@test-owner.dev" });
  await browser.request("POST", "/auth/email-code/verify", { email: "owner@test-owner.dev", code: codeFrom() });
  const passkeys = (await browser.request("GET", "/auth/me")).body.passkeys;
  assert.equal(passkeys.length, 2);
  assert.equal((await browser.request("DELETE", `/auth/passkeys/${encodeURIComponent(passkeys[0].id)}`)).status, 200);
  assert.equal((await browser.request("DELETE", `/auth/passkeys/${encodeURIComponent(passkeys[1].id)}`)).status, 409);
});
