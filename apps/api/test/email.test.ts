import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSender } from "../src/config.ts";
import { BrevoEmail } from "../src/mail/email.ts";

// The Brevo adapter against a stubbed HTTP call: exact request shape, and failures that surface only the status.

type Call = { url: string; init: RequestInit };
const stub = (status: number, calls: Call[]) => (async (url: string | URL | Request, init?: RequestInit) => {
  calls.push({ url: String(url), init: init! });
  return new Response(status === 201 ? JSON.stringify({ messageId: "<m@brevo>" }) : JSON.stringify({ code: "unauthorized", message: "Key not found: xkeysib-secret" }), { status });
}) as typeof fetch;

test("Brevo: sends one transactional email with the API key header and a plain-text body", async () => {
  const calls: Call[] = [];
  await new BrevoEmail("xkeysib-secret", "Portfolio Dashboard <owner@site.dev>", stub(201, calls)).send({ to: "owner@site.dev", subject: "Your dashboard sign-in link", text: "Open https://site.dev/admin/#/link?token=x" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.brevo.com/v3/smtp/email");
  assert.equal(calls[0].init.method, "POST");
  assert.deepEqual(calls[0].init.headers, { "api-key": "xkeysib-secret", "content-type": "application/json", accept: "application/json" });
  assert.deepEqual(JSON.parse(String(calls[0].init.body)), {
    sender: { name: "Portfolio Dashboard", email: "owner@site.dev" },
    to: [{ email: "owner@site.dev" }],
    subject: "Your dashboard sign-in link",
    textContent: "Open https://site.dev/admin/#/link?token=x",
  });
  assert.ok(calls[0].init.signal, "the request has a timeout");
});

test("Brevo: a refused request fails with the status only, never the provider's body or the key", async () => {
  const failing = new BrevoEmail("xkeysib-secret", "owner@site.dev", stub(401, []));
  await assert.rejects(() => failing.send({ to: "owner@site.dev", subject: "s", text: "t" }), (error: Error) => {
    assert.equal(error.message, "email provider responded 401");
    assert.doesNotMatch(error.message, /xkeysib/);
    return true;
  });
});

test("sender addresses: bare, named and quoted forms; anything else is refused", () => {
  assert.deepEqual(parseSender("owner@site.dev"), { name: null, email: "owner@site.dev" });
  assert.deepEqual(parseSender("Portfolio <owner@site.dev>"), { name: "Portfolio", email: "owner@site.dev" });
  assert.deepEqual(parseSender('"Abi\'s Portfolio" <owner@site.dev>'), { name: "Abi's Portfolio", email: "owner@site.dev" });
  for (const bad of ["", "Portfolio", "<owner@site.dev", "a b@site.dev", "Portfolio <not-an-address>"]) assert.throws(() => parseSender(bad), /EMAIL_FROM/, bad);
});
