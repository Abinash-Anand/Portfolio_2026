import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { resolve } from "node:path";

// One owner session through the whole lifecycle, in order: first passkey, import, edit, validate, create, publish,
// preview, sign out and back in. The virtual authenticator persists across the steps like a real device would.
test.describe.configure({ mode: "serial" });

const API = "http://localhost:3100/api";
let context: BrowserContext;
let page: Page;
const snapshot = async () => (await (await fetch(`${API}/public/snapshot`, { headers: { authorization: `Bearer ${"b".repeat(40)}` } })).json());

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext();
  page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
});
test.afterAll(async () => { await context.close(); });

test("first visit: the setup token enrols a passkey and signs the owner in", async () => {
  await page.goto("/admin/");
  await expect(page.getByRole("heading", { name: "Set up your passkey" })).toBeVisible();
  await page.getByLabel("Setup token").fill("wrong-token");
  await page.getByRole("button", { name: "Create passkey" }).click();
  await expect(page.getByRole("alert")).toContainText(/setup token/i);
  await page.getByLabel("Setup token").fill("s".repeat(40));
  await page.getByLabel("Name this device").fill("E2E laptop");
  await page.getByRole("button", { name: "Create passkey" }).click();
  await expect(page.getByRole("heading", { name: "Import your current site" })).toBeVisible();
});

test("importing portfolio.json makes every project editable and publishes it once", async () => {
  await page.setInputFiles("input[type=file]", resolve("portfolio.json"));
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
  await expect(page.locator(".row-title")).toHaveCount(4);
  expect((await snapshot()).document.projects.map((project: { slug: string }) => project.slug)).toEqual(["synthgraph", "parkrabbit", "eber-app", "founderx"]);
});

test("editing a project saves a private draft; invalid JSON blocks saving with the reason", async () => {
  await page.locator(".row-title", { hasText: "ParkRabbit" }).click();
  await page.getByLabel("Summary").fill("Edited in the dashboard e2e test.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await expect(page.locator(".sidebar nav b")).toHaveText("1");
  expect((await snapshot()).document.projects[1].metadata.summary).not.toBe("Edited in the dashboard e2e test.");

  const advanced = page.locator("textarea.code");
  const original = await advanced.inputValue();
  await advanced.fill("{ not json");
  await expect(page.getByRole("alert")).toContainText("not valid JSON");
  await expect(page.getByRole("button", { name: /Save draft/ })).toBeDisabled();
  await advanced.fill(JSON.stringify({ ...JSON.parse(original), narrative: { problem: 7 } }));
  await expect(page.getByRole("alert")).toContainText("narrative");
  await advanced.fill(original);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a new project appears on the site only after it is shown and published", async () => {
  await page.goto("/admin/#/projects");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Title").fill("Field Notes");
  await expect(page.getByLabel("Slug")).toHaveValue("field-notes");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/#\/projects\/field-notes$/);
  await page.getByLabel("Summary").fill("A new product created in the dashboard.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.getByLabel("Shown on site").check();
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();

  await page.goto("/admin/#/publish");
  await expect(page.getByText("Field Notes")).toBeVisible();
  await page.getByRole("button", { name: "Publish site" }).click();
  await expect(page.getByText(/Published\. The site rebuilds/)).toBeVisible();
  const published = await snapshot();
  expect(published.document.projects.map((project: { slug: string }) => project.slug)).toEqual(["synthgraph", "parkrabbit", "eber-app", "founderx", "field-notes"]);
  expect(published.document.projects[1].metadata.summary).toBe("Edited in the dashboard e2e test.");
});

test("preview renders the real site from drafts", async () => {
  const preview = await context.newPage();
  await preview.goto("/admin/preview.html");
  await expect(preview.locator("a.project-row .project-title")).toHaveText(["SynthGraph", "ParkRabbit", "Eber", "FounderX", "Field Notes"], { ignoreCase: true });
  await preview.close();
});

test("signing out ends the session; the passkey signs back in", async () => {
  await page.goto("/admin/#/account");
  await expect(page.getByText("E2E laptop")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in with passkey" })).toBeVisible();
  expect((await (await page.request.get("/api/admin/overview")).status())).toBe(401);
  await page.getByRole("button", { name: "Sign in with passkey" }).click();
  await expect(page.locator(".sidebar")).toBeVisible();
});
