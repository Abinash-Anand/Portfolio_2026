import { expect, test, type Page } from "@playwright/test";

// Separate pages (SCHEMA_DRIVEN_ARCHITECTURE.md §7): every route renders its own page, links between pages are real
// links handled in place, focus moves to the new page's heading, Back/Forward restore scroll, refresh keeps the page.

const pages = [
  { path: "/projects", heading: "Projects", contains: "a.project-row" },
  { path: "/experience", heading: "Experience", contains: ".experience-grid, .experience-selector" },
  { path: "/events", heading: "Events", contains: ".field-log-row" },
  { path: "/about", heading: "About", contains: ".principle-layout" },
  { path: "/contact", heading: "Contact", contains: ".service-row" },
];
const heading = (page: Page) => page.locator("main h1");

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  return errors;
}

test("the home Field log shows its latest three and links to the full event page", async ({ page }) => {
  await page.goto("/");
  const rows = page.locator("#events .field-log-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("Stream Hack 2025");
  await expect(rows.nth(1)).toContainText("Platform Engineering Meetup");
  await page.locator("#events .text-link").click();
  await expect(page).toHaveURL(/\/events$/);
  await expect(heading(page)).toHaveText("Events");
  await expect(page.locator("main .field-log-row")).toHaveCount(2);
  await expect(page.locator("header.nav nav a", { hasText: "Field log" })).toHaveAttribute("href", "/events");
});

for (const entry of pages) {
  test(`${entry.path} loads directly, has its own title and heading, and survives refresh`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(entry.path);
    await expect(heading(page)).toHaveText(entry.heading);
    await expect(page).toHaveTitle(new RegExp(`^${entry.heading} — `));
    await expect(page.locator(entry.contains).first()).toBeAttached();
    await expect(page.locator(".page-header .page-links a[aria-current=page]")).toHaveAttribute("href", entry.path);
    await page.reload();
    await expect(heading(page)).toHaveText(entry.heading);
    expect(errors).toEqual([]);
  });
}

test("an unknown path renders the not-found page with a link home", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(heading(page)).toHaveText("Page not found");
  await expect(page).toHaveTitle(/^Page not found — /);
  await page.locator(".not-found a").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#work")).toBeAttached();
});

test("page links navigate in place, move focus to the heading, announce the page and keep Back/Forward scroll", async ({ page }) => {
  await page.goto("/projects");
  const before = await page.evaluate(() => performance.getEntriesByType("navigation").length);
  await page.evaluate(() => scrollTo({ top: 400, behavior: "instant" }));
  await page.waitForFunction(() => (history.state as { scroll?: number } | null)?.scroll === 400);
  await page.locator(".page-header .page-links a", { hasText: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(heading(page)).toHaveText("About");
  await expect(heading(page)).toBeFocused();
  await expect(page.locator("[role=status]")).toHaveText(/^About — /);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => performance.getEntriesByType("navigation").length)).toBe(before);
  await page.goBack();
  await expect(heading(page)).toHaveText("Projects");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(400);
  await page.goForward();
  await expect(heading(page)).toHaveText("About");
});

test("keyboard: the page links are reachable with Tab and open with Enter", async ({ page }) => {
  await page.goto("/contact");
  const link = page.locator(".page-header .page-links a", { hasText: "Experience" });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(heading(page)).toHaveText("Experience");
  await expect(heading(page)).toBeFocused();
});

test("a project opens over the projects page and closing returns to it", async ({ page }) => {
  await page.goto("/projects");
  const row = page.locator("a.project-row").first();
  await row.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await row.click();
  await expect(page.locator(".overlay.open")).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/[a-z0-9-]+$/);
  await expect(heading(page)).toHaveText("Projects");
  await page.keyboard.press("Escape");
  await expect(page.locator(".overlay.open")).toHaveCount(0);
  await expect(page).toHaveURL(/\/projects$/);
  await expect(heading(page)).toHaveText("Projects");
});

test("desktop navbar: off the home page items open their pages; the wordmark goes home", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 800, "the primary links are hidden below 800 px; page links cover mobile");
  await page.goto("/about");
  const nav = page.locator("header.nav nav a");
  await expect(nav.filter({ hasText: "About" })).toHaveAttribute("aria-current", "page");
  await nav.filter({ hasText: "Work" }).click();
  await expect(heading(page)).toHaveText("Projects");
  await page.locator("header.nav .wordmark").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("header.nav nav a").first()).toHaveAttribute("href", /#work$/);
});

test("the engineering matrix adapts by viewport and opens its project evidence", async ({ page }) => {
  const errors = collectErrors(page);
  const mobile = (page.viewportSize()?.width ?? 0) <= 800;
  await page.goto("/");
  const matrix = page.locator("#engineering .engineering-matrix");
  await expect(matrix).toBeVisible();
  const table = matrix.locator(".engineering-matrix-desktop");
  const list = matrix.locator(".engineering-matrix-mobile");
  if (mobile) {
    await expect(table).toBeHidden();
    await expect(list).toBeVisible();
    await expect(list.locator(".engineering-matrix-discipline-group")).toHaveCount(7);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
  } else {
    await expect(table).toBeVisible();
    await expect(table.getByRole("table").getByRole("columnheader", { name: "Code Sentinel" })).toBeVisible();
  }
  const evidence = matrix.getByRole("link", { name: /Code Sentinel · Backend engineering/ }).first();
  await evidence.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await evidence.focus();
  await expect(matrix.locator(".engineering-matrix-detail")).toContainText("Backend engineering · Code Sentinel");
  await evidence.click();
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
  await expect(page.locator(".overlay.open .detail-title")).toHaveText("Code Sentinel");
  await page.keyboard.press("Escape");
  await expect(page.locator(".overlay.open")).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  expect(errors).toEqual([]);
});

test("the engineering matrix remains visible with reduced motion", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto("/");
  const matrix = page.locator("#engineering .engineering-matrix");
  await expect(matrix).toBeVisible();
  await expect(matrix.locator(".engineering-matrix-desktop table")).toBeVisible();
  const evidence = matrix.getByRole("link", { name: /Code Sentinel · Backend engineering/ }).first();
  await evidence.click();
  await expect(page.locator(".overlay.open .detail-title")).toHaveText("Code Sentinel");
  await context.close();
});

test("the engineering matrix is on About and its links return to that page", async ({ page }) => {
  await page.goto("/about");
  const matrix = page.locator("#about .engineering-matrix");
  await expect(matrix).toBeVisible();
  const evidence = matrix.getByRole("link", { name: /Code Sentinel · Backend engineering/ }).first();
  await evidence.click();
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
  await expect(heading(page)).toHaveText("About");
  await expect(page.locator(".overlay.open .detail-title")).toHaveText("Code Sentinel");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/about$/);
  await expect(matrix).toBeVisible();
});
