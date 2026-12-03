import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { loadConfig } from "../src/config.ts";
import { Browser, startTestApp, type TestApp } from "./helpers.ts";

let server: TestApp;
before(async () => { server = await startTestApp(); });
after(async () => { await server.close(); });

test("health and readiness report a migrated database", async () => {
  const browser = new Browser(server.url);
  assert.deepEqual((await browser.request("GET", "/health")).body, { status: "ok" });
  assert.deepEqual((await browser.request("GET", "/health/ready")).body, { db: "up", migrations: "current" });
});

test("errors are problem+json without internals, and security headers are set", async () => {
  const response = await new Browser(server.url).request("GET", "/does-not-exist");
  assert.equal(response.status, 404);
  assert.match(response.headers.get("content-type") ?? "", /application\/problem\+json/);
  assert.equal(response.body.status, 404);
  assert.equal(response.headers.get("x-powered-by"), null);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
});

test("configuration fails fast on missing or unsafe values", () => {
  const base = { DATABASE_URL: "postgres://x", PUBLIC_SITE_ORIGIN: "https://site.dev", ADMIN_EMAIL: "Owner@Site.dev", MAGIC_LINK_PEPPER: "p".repeat(40), BUILD_READ_TOKEN: "b".repeat(40), BREVO_API_KEY: "xkeysib-x", EMAIL_FROM: "Portfolio <owner@site.dev>" };
  const config = loadConfig(base);
  assert.equal(config.adminEmail, "owner@site.dev");
  assert.equal(config.secureCookies, true);
  assert.equal(config.webauthnRpId, "site.dev");
  assert.equal(config.email.transport, "brevo", "https origins default to Brevo");
  assert.throws(() => loadConfig({ ...base, ADMIN_EMAIL: "" }), /ADMIN_EMAIL is required/);
  assert.throws(() => loadConfig({ ...base, PUBLIC_SITE_ORIGIN: "http://site.dev" }), /must be https/);
  assert.throws(() => loadConfig({ ...base, BUILD_READ_TOKEN: "short" }), /at least 32/);
  assert.throws(() => loadConfig({ ...base, EMAIL_TRANSPORT: "console" }), /only allowed for a localhost/);
  assert.throws(() => loadConfig({ ...base, BREVO_API_KEY: "" }), /BREVO_API_KEY is required/);
  assert.throws(() => loadConfig({ ...base, EMAIL_FROM: "" }), /EMAIL_FROM is required/);
  assert.throws(() => loadConfig({ ...base, EMAIL_FROM: "not an address" }), /EMAIL_FROM must be/);
  assert.throws(() => loadConfig({ ...base, EMAIL_TRANSPORT: "smtp" }), /console, brevo or resend/);
  assert.equal(loadConfig({ ...base, EMAIL_TRANSPORT: "resend", RESEND_API_KEY: "re_x" }).email.transport, "resend");
});

test("HTTP rate limits apply per client (sign-in link requests: 5 per 15 minutes)", async () => {
  const browser = new Browser(server.url);
  const statuses = [];
  for (let request = 0; request < 6; request++) statuses.push((await browser.request("POST", "/auth/magic-link/request", { email: "someone@else.dev" })).status);
  assert.deepEqual(statuses, [202, 202, 202, 202, 202, 429]);
});
