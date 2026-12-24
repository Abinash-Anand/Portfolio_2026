import { defineConfig, devices } from "@playwright/test";

// Browser regression suite for interactions the offline node tests cannot certify (routing, overlay lifecycle, focus,
// responsive and reduced-motion behaviour). It drives the development server in fixture mode, so it needs no token
// and no network. Set E2E_BASE_URL to reuse a server that is already running instead of starting one.
// Simulated input only: it does not replace a physical trackpad/mouse/touch pass from REGRESSION_CHECKLIST.md.
const existing = process.env.E2E_BASE_URL;
const port = Number(process.env.E2E_PORT ?? 4318);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // CI keeps a trace of every failed test and writes an HTML report (uploaded by the e2e job when it fails), so a
  // failure that only happens on the slower runners can be read afterwards. Retries stay off: a flake must show.
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: existing ?? `http://localhost:${port}`, trace: process.env.CI ? "retain-on-failure" : "off" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: existing ? undefined : {
    command: `pnpm exec vite --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    env: { VITE_PORTFOLIO_DATA_MODE: "fixture" },
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
