import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { outbox } from "../playwright.dashboard.config";

// One owner session through the whole lifecycle, in order: email-link sign-in, first passkey, import, edit, validate, create, publish,
// preview, sign out and back in. The virtual authenticator persists across the steps like a real device would.
test.describe.configure({ mode: "serial" });

const API = "http://localhost:3100/api";
let context: BrowserContext;
let page: Page;
const snapshot = async () => (await (await fetch(`${API}/public/snapshot`, { headers: { authorization: `Bearer ${"b".repeat(40)}` } })).json());

/** The newest sign-in link the API's console email adapter wrote to the outbox file. */
function latestSignInLink(): string {
  const messages = existsSync(outbox) ? readFileSync(outbox, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  const link = /#\/link\?token=[a-f0-9]{64}/.exec([...messages].reverse().find((message) => /sign-in link/.test(message.subject))?.text ?? "")?.[0];
  if (!link) throw new Error("no sign-in link in the outbox");
  return link;
}

test.beforeAll(async ({ browser }) => {
  rmSync(outbox, { force: true });
  context = await browser.newContext();
  page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
});
test.afterAll(async () => { await context.close(); });

test("first visit: an email link signs the owner in, then this device's passkey is added", async () => {
  await page.goto("/admin/");
  await expect(page.getByText("No passkey yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Sign in with an email link" }).click();
  await expect(page.getByLabel("Email")).toBeFocused();
  await page.getByLabel("Email").fill("someone@else.dev");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("If that address can sign in, a link is on its way.")).toBeVisible();
  expect(existsSync(outbox) && /sign-in link/.test(readFileSync(outbox, "utf8"))).toBe(false);
  await expect(page.getByRole("status")).toBeFocused();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Sign in with an email link" }).click();
  await page.getByLabel("Email").fill("owner@e2e-owner.dev");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("If that address can sign in, a link is on its way.")).toBeVisible();

  const link = latestSignInLink();
  await page.goto(`/admin/${link}`);
  await expect(page.getByRole("heading", { name: "Continue to your dashboard" })).toBeVisible();
  expect(await (await page.request.get("/api/auth/status")).json()).toMatchObject({ signedIn: false });   // opening the link alone does nothing
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Add this device" })).toBeVisible();
  await page.getByLabel("Name this device").fill("E2E laptop");
  await page.getByRole("button", { name: "Add passkey" }).click();
  await expect(page.getByRole("heading", { name: "Import your current site" })).toBeVisible();

  const stranger = await context.browser()!.newContext();   // signed out, like another device
  const reuse = await stranger.newPage();
  await reuse.goto(`/admin/${link}`);
  await reuse.getByRole("button", { name: "Continue" }).click();
  await expect(reuse.getByRole("alert")).toContainText("expired or was already used");
  await stranger.close();
});

test("importing portfolio.json makes every project editable and publishes it once", async () => {
  await page.setInputFiles("input[type=file]", resolve("portfolio.json"));
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
  await expect(page.locator(".row-title")).toHaveCount(4);
  expect((await snapshot()).document.projects.map((project: { slug: string }) => project.slug)).toEqual(["synthgraph", "parkrabbit", "eber-app", "founderx"]);
});

test("each structured site section can edit a field and discard its draft", async () => {
  const edits: { section: string; label: string; value: string; index?: number }[] = [
    { section: "person", label: "Name", value: "Edited profile" },
    { section: "experience", label: "Company", value: "Edited company", index: 0 },
    { section: "education", label: "Institution", value: "Edited institution", index: 0 },
    { section: "technologies", label: "Group name", value: "Edited skills", index: 0 },
    { section: "engineeringPrinciples", label: "Lens", value: "Edited principle", index: 0 },
    { section: "services", label: "Title", value: "Edited service", index: 0 },
    { section: "contact", label: "Email", value: "edited@example.dev" },
    { section: "labels", label: "Project cursor", value: "Edited cursor" },
  ];
  await page.setViewportSize({ width: 390, height: 844 });
  for (const edit of edits) {
    await page.goto(`/admin/#/site/${edit.section}`);
    const field = page.getByLabel(edit.label, { exact: true });
    await (edit.index === undefined ? field : field.nth(edit.index)).fill(edit.value);
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByRole("status")).toContainText("Draft saved.");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Discard draft" }).click();
    await expect(page.getByRole("button", { name: "Discard draft" })).toHaveCount(0);
  }
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.goto("/admin/#/projects");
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

test("a project and event appear on the site only after drafts are published", async () => {
  await page.goto("/admin/#/projects");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Title").fill("Field Notes");
  await expect(page.getByLabel("Slug")).toHaveValue("field-notes");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/#\/projects\/field-notes$/);
  await page.getByLabel("Summary").fill("A new product created in the dashboard.");
  await page.getByRole("button", { name: "Start structured chapters" }).click();
  await page.getByRole("button", { name: "Add overview" }).click();
  await page.getByLabel("Heading (optional)").fill("E2E overview");
  await page.getByLabel("Paragraphs").fill("A structured project chapter saved from the dashboard.");
  await page.getByRole("group", { name: "Disciplines" }).getByLabel("Frontend").check();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.getByLabel("Shown on site").check();
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();

  await page.goto("/admin/#/events");
  await page.getByRole("button", { name: "Add event" }).click();
  await page.getByLabel("Title", { exact: true }).fill("E2E Field Log");
  await expect(page.getByLabel("Slug")).toHaveValue("e2e-field-log");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/#\/events\/e2e-field-log$/);
  await page.getByLabel("Organizer").fill("Dashboard test");
  await page.getByLabel("Related project").selectOption("field-notes");
  await page.getByLabel("Disciplines").selectOption(["frontend"]);
  await page.getByLabel("Outcome").fill("Published from the dashboard.");
  await page.getByRole("button", { name: "Add link" }).click();
  await page.getByLabel("Event link 1 label").fill("Event evidence");
  await page.getByLabel("Event link 1 URL").fill("https://example.dev/event-evidence");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved.");

  await page.goto("/admin/#/design");
  await page.getByLabel("Color paper", { exact: true }).fill("#f5f5f1");
  await page.getByLabel("Color muted", { exact: true }).fill("#aaaaaa");
  await expect(page.getByRole("status")).toContainText("Contrast warning: Muted text on paper");
  await page.getByLabel("Color muted", { exact: true }).fill("#70706b");
  const liveSite = page.frameLocator('iframe[title="Live theme preview"]');
  await expect.poll(() => liveSite.locator("html").evaluate((element) => getComputedStyle(element).getPropertyValue("--color-paper").trim())).toBe("#f5f5f1");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toContainText("Theme draft saved.");

  await page.goto("/admin/#/pages");
  await page.getByRole("link", { name: /Home/ }).click();
  await page.getByRole("button", { name: "Move Field Log section up" }).click();
  await page.getByLabel("Show Stack section").uncheck();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toContainText("Page draft saved.");

  const draftPreview = await context.newPage();
  await draftPreview.goto("/admin/preview.html");
  await expect.poll(() => draftPreview.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim())).toBe("#f5f5f1");
  await expect.poll(() => draftPreview.evaluate(() => {
    const events = document.getElementById("events");
    const experience = document.getElementById("experience");
    return Boolean(events && experience && (events.compareDocumentPosition(experience) & Node.DOCUMENT_POSITION_FOLLOWING));
  })).toBe(true);
  await expect.poll(() => draftPreview.evaluate(() => document.getElementById("stack") === null)).toBe(true);
  await draftPreview.close();

  await page.goto("/admin/#/pages/home");
  await page.getByLabel("Show Stack section").check();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toContainText("Page draft saved.");

  await page.setViewportSize({ width: 1360, height: 900 });
  await page.goto("/admin/#/publish");
  await expect(page.getByText("Field Notes")).toBeVisible();
  await expect(page.getByText("E2E Field Log")).toBeVisible();
  await page.getByRole("button", { name: "Publish site" }).click();
  await expect(page.getByText(/Published\. The site rebuilds/)).toBeVisible();
  const published = await snapshot();
  expect(published.document.projects.map((project: { slug: string }) => project.slug)).toEqual(["synthgraph", "parkrabbit", "eber-app", "founderx", "field-notes"]);
  expect(published.document.projects[1].metadata.summary).toBe("Edited in the dashboard e2e test.");
  expect(published.document.projects[4].metadata.disciplines).toContain("frontend");
  expect(published.document.projects[4].metadata.caseStudyContent.overview).toEqual({ title: "E2E overview", paragraphs: ["A structured project chapter saved from the dashboard."] });
  expect(published.document.events).toContainEqual(expect.objectContaining({ slug: "e2e-field-log", project: "field-notes", disciplines: ["frontend"] }));
  expect(published.bundle.theme.color.paper).toBe("#f5f5f1");
  expect(published.bundle.pages.home.children.findIndex((node: { id: string }) => node.id === "field-log")).toBeLessThan(published.bundle.pages.home.children.findIndex((node: { id: string }) => node.id === "experience"));
});

test("preview renders the real site from drafts", async () => {
  const preview = await context.newPage();
  await preview.goto("/admin/preview.html");
  await expect(preview.locator("a.project-row .project-title")).toHaveText(["SynthGraph", "ParkRabbit", "Eber", "FounderX", "Field Notes"], { ignoreCase: true });
  await expect(preview.getByText("E2E Field Log")).toBeVisible();
  await preview.close();
});

test("signing out ends the session; the passkey signs back in", async () => {
  await page.goto("/admin/#/account");
  await expect(page.getByText("E2E laptop")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
  expect((await (await page.request.get("/api/admin/overview")).status())).toBe(401);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".sidebar")).toBeVisible();
});
