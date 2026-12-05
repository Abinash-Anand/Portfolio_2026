import { expect, test } from "@playwright/test";

// "How I engineer" on /about (redesign F.5, Evidence → A): one ruled row per piece of written evidence, each linking to
// the case study it names; disciplines that are only tagged share one "Also worked on" line. No table, no empty marks.

test("each evidence row names a discipline, the evidence, its project link and level, and opens the case study", async ({ page }) => {
  await page.goto("/about");
  const rows = page.locator(".engineering-rows li");
  await expect(rows.first()).toBeVisible();
  const first = rows.first();
  await expect(first.locator(".engineering-proof")).not.toBeEmpty();
  await expect(first.locator(".evidence-label")).toBeVisible();
  const link = first.locator("a.engineering-source");
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^\/projects\/[a-z0-9-]+$/);
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".overlay.open")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await page.keyboard.press("Escape");
  await expect(page.locator(".overlay.open")).toHaveCount(0);
});

test("no matrix: no table, no empty marks, tag-only disciplines in one line; home has none of it", async ({ page }) => {
  await page.goto("/about");
  await expect(page.locator(".engineering table, .engineering-mark")).toHaveCount(0);
  const summary = page.locator(".engineering-also-worked");
  await expect(summary).toHaveCount(1);
  await expect(summary).toContainText("Also worked on: Software design, Architecture, System design");
  for (const discipline of ["Software design", "Architecture", "System design"]) await expect(page.locator(".engineering-rows h3", { hasText: discipline })).toHaveCount(0);
  await page.goto("/");
  await expect(page.locator(".engineering")).toHaveCount(0);
});

test("About uses the same paper background as every page", async ({ page }) => {
  await page.goto("/about");
  const about = await page.locator("section.about").evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.goto("/projects");
  const projects = await page.locator("body").evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(about).toBe(projects);
});

test("reduced motion: the evidence list is fully visible", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/about");
  const list = page.locator(".engineering");
  await list.scrollIntoViewIfNeeded();
  await expect(list).toBeVisible();
  await context.close();
});
