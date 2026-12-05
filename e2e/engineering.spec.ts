import { expect, test } from "@playwright/test";

// "How I engineer" (SCHEMA_DRIVEN_ARCHITECTURE.md §8.1): each mark opens the case study it names; hover/focus fills the
// detail line; below 800 px the same marks are a list.

const wide = (width: number | undefined) => (width ?? 0) > 800;

test("each mark opens its project's case study, and focus describes it in the detail line", async ({ page }) => {
  await page.goto("/");
  const desktop = wide(page.viewportSize()?.width);
  const marks = page.locator(desktop ? ".engineering-table a.engineering-mark" : ".engineering-list a.engineering-line");
  await expect(marks.first()).toBeAttached();
  const first = marks.first();
  const href = await first.getAttribute("href");
  expect(href).toMatch(/^\/projects\/[a-z0-9-]+$/);
  if (desktop) {
    await first.focus();
    await expect(page.locator(".engineering-detail")).toContainText(" · ");
    await expect(page.locator(".engineering-detail .evidence-label")).toBeVisible();
  }
  await first.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await first.click();
  await expect(page.locator(".overlay.open")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await page.keyboard.press("Escape");
  await expect(page.locator(".overlay.open")).toHaveCount(0);
});

test("the matrix is a labelled table on desktop and a list on mobile, never both", async ({ page }) => {
  await page.goto("/about");
  const desktop = wide(page.viewportSize()?.width);
  await expect(page.locator(".engineering-table")).toBeVisible({ visible: desktop });
  await expect(page.locator(".engineering-list")).toBeVisible({ visible: !desktop });
  await expect(page.locator(".engineering-table caption")).toHaveText("Every layer, with evidence.");
  expect(await page.locator(".engineering-table th[scope=row]").count()).toBeGreaterThan(0);
  for (const label of await page.locator(".engineering-table a.engineering-mark").evaluateAll((links) => links.map((link) => link.getAttribute("aria-label")))) expect(label).toMatch(/ · .+ — /);
});

test("reduced motion: the matrix is fully visible", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await page.evaluate(() => document.getElementById("engineering")?.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator("#engineering h2")).toBeVisible();
  await context.close();
});
