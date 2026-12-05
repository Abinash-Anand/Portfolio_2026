import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Dashboard browser tests: a real API (apps/api) on an emptied *_test database, the Vite dev server proxying /api to
// it, and Chromium's virtual WebAuthn authenticator standing in for Touch ID / Windows Hello. Simulated input only.
const database = process.env.E2E_DATABASE_URL ?? "postgres://portfolio:portfolio@localhost:5433/portfolio_test";
const apiPort = 3100;
const sitePort = 4319;
const secret = (character: string) => character.repeat(40);
/** The console email adapter appends each message here, so the tests can open the sign-in link. */
export const outbox = resolve("test-results/dashboard-outbox.jsonl");

export default defineConfig({
  testDir: "e2e-dashboard",
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${sitePort}`, trace: "off", ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 } },
  webServer: [
    {
      command: `pnpm --filter @portfolio/api build && cd apps/api && node scripts/reset-db.mjs && node dist/apps/api/src/main.js`,
      url: `http://localhost:${apiPort}/api/health/ready`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        PORT: String(apiPort), DATABASE_URL: database, PUBLIC_SITE_ORIGIN: `http://localhost:${sitePort}`, ADMIN_EMAIL: "owner@e2e-owner.dev",
        MAGIC_LINK_PEPPER: secret("p"), EMAIL_OUTBOX_FILE: outbox, BUILD_READ_TOKEN: secret("b"), EMAIL_TRANSPORT: "console",
        // One simulated owner does a day's editing in about a minute; the app-wide limit is raised for that. The sign-in
        // limits (stricter, per route) stay as in production.
        RATE_LIMIT_PER_MINUTE: "1000",
        // Video storage with made-up credentials: the tests intercept every request to R2 and the media domain.
        R2_ACCOUNT_ID: "0".repeat(32), R2_ACCESS_KEY_ID: "e2e-key", R2_SECRET_ACCESS_KEY: secret("r"), R2_BUCKET: "portfolio-media", MEDIA_PUBLIC_BASE: "https://media.e2e-owner.dev",
      },
    },
    {
      command: `pnpm exec vite --port ${sitePort} --strictPort`,
      url: `http://localhost:${sitePort}/admin/`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { PORTFOLIO_API_DEV_URL: `http://localhost:${apiPort}`, VITE_PORTFOLIO_DATA_MODE: "fixture" },
    },
  ],
});
