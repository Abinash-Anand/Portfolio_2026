import type { INestApplication } from "@nestjs/common";
import { createApp } from "../src/main.ts";
import { loadConfig, type Config } from "../src/config.ts";
import { createDataSource } from "../src/database/database.ts";

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://portfolio:portfolio@localhost:5433/portfolio_test";
export const ORIGIN = "http://localhost:8443";

export function testConfig(overrides: Record<string, string> = {}): Config {
  return loadConfig({
    DATABASE_URL: TEST_DATABASE_URL,
    PUBLIC_SITE_ORIGIN: ORIGIN,
    ADMIN_EMAIL: "owner@test-owner.dev",
    MAGIC_LINK_PEPPER: "p".repeat(40),
    BUILD_READ_TOKEN: "b".repeat(40),
    ...overrides,
  });
}

/** Drops every table so each test file starts from an empty, freshly migrated database. */
export async function resetDatabase(): Promise<void> {
  const db = createDataSource(TEST_DATABASE_URL);
  await db.initialize();
  try {
    await db.query("drop schema public cascade; create schema public;");
  } finally {
    await db.destroy();
  }
}

export type TestApp = { app: INestApplication; url: string; config: Config; close(): Promise<void> };

export type SentEmail = { to: string; subject: string; text: string };
export async function startTestApp(overrides: Record<string, string> = {}, options: { throttle?: boolean } = {}): Promise<TestApp & { sent: SentEmail[] }> {
  await resetDatabase();
  const config = testConfig(overrides);
  const sent: SentEmail[] = [];
  const { app, close } = await createApp(config, { logger: false, throttle: options.throttle ?? true, email: { async send(message) { sent.push(message); } } });
  await app.listen(0, "127.0.0.1");
  const address = app.getHttpServer().address() as { port: number };
  return { app, url: `http://127.0.0.1:${address.port}/api`, config, close, sent };
}

/** A browser signed in as the owner via the magic-link flow. */
export async function signedIn(server: TestApp & { sent: SentEmail[] }): Promise<Browser> {
  const browser = new Browser(server.url);
  await browser.request("POST", "/auth/magic-link/request", { email: server.config.adminEmail });
  const token = /#\/link\?token=([a-f0-9]{64})/.exec([...server.sent].reverse().find((message) => /sign-in link/.test(message.subject))?.text ?? "")?.[1];
  const verified = await browser.request("POST", "/auth/magic-link/verify", { token });
  if (verified.status !== 200) throw new Error(`sign-in failed: ${JSON.stringify(verified.body)}`);
  return browser;
}

/** A minimal cookie-keeping HTTP client that behaves like the dashboard in a browser (same Origin, CSRF header). */
export class Browser {
  private cookies = new Map<string, string>();
  constructor(private readonly base: string) {}
  get csrf(): string | undefined { return this.cookies.get("csrf") ?? this.cookies.get("__Host-csrf"); }
  hasSession(): boolean { return this.cookies.has("session") || this.cookies.has("__Host-session"); }
  async request(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: any; headers: Headers }> {
    const response = await fetch(`${this.base}${path}`, {
      method,
      headers: {
        origin: ORIGIN,
        ...(body === undefined || body instanceof Uint8Array ? {} : { "content-type": "application/json" }),
        ...(this.csrf && method !== "GET" ? { "x-csrf-token": this.csrf } : {}),
        cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; "),
        ...headers,
      },
      body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body),
    });
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const index = pair.indexOf("=");
      const name = pair.slice(0, index);
      const value = pair.slice(index + 1);
      if (!value || /max-age=0|expires=thu, 01 jan 1970/i.test(line)) this.cookies.delete(name); else this.cookies.set(name, value);
    }
    const text = await response.text();
    let parsed: unknown = text;
    try { parsed = text ? JSON.parse(text) : undefined; } catch {}
    return { status: response.status, body: parsed, headers: response.headers };
  }
}
