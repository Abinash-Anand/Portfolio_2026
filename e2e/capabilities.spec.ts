import { expect, test } from "@playwright/test";

// Capabilities (B09, makeoverTaskList.md M2.8): a row opens beneath on hover or keyboard focus with its one line and
// "Discuss a project"; a click still opens the capability pop-up. Simulated input in headless Chromium.

test("keyboard focus opens a row with its line and Discuss a project; Enter opens the pop-up", async ({ page }) => {
  await page.goto("/contact");
  // Sections above load on demand; act once they have rendered so the rows stay put.
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".contact-title")).toBeAttached();
  const row = page.locator(".service-row").first();
  await row.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const open = page.locator(".service-item").first().locator(".service-open");
  expect(Math.round((await open.boundingBox())?.height ?? 0)).toBe(0);
  await row.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(row).toBeFocused();
  await expect.poll(async () => Math.round((await open.boundingBox())?.height ?? 0)).toBeGreaterThan(40);
  await expect(page.locator(".service-item").first().locator(".service-discuss")).toHaveAttribute("href", /^mailto:/);
  await page.keyboard.press("Enter");
  await expect(page.locator(".overlay.open")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".overlay.open")).toHaveCount(0);
});

test("hovering a row opens it and turns the arrow", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/contact");
  // Sections above load on demand; act once they have rendered so the rows stay put.
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".contact-title")).toBeAttached();
  const item = page.locator(".service-item").nth(1);
  await item.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const arrow = item.locator(".service-row i");
  expect(await arrow.evaluate((element) => getComputedStyle(element).rotate)).toBe("90deg");
  await item.locator(".service-row").hover();
  await expect.poll(async () => Math.round((await item.locator(".service-open").boundingBox())?.height ?? 0)).toBeGreaterThan(40);
  await expect.poll(() => arrow.evaluate((element) => getComputedStyle(element).rotate)).toBe("none");
});

test("Tab from an open row reaches Discuss a project and keeps the row open", async ({ page }) => {
  await page.goto("/contact");
  // Sections above load on demand; act once they have rendered so the rows stay put.
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".contact-title")).toBeAttached();
  const item = page.locator(".service-item").first();
  const row = item.locator(".service-row");
  await row.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await row.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(item.locator(".service-discuss")).toBeFocused();
  await expect.poll(async () => Math.round((await item.locator(".service-open").boundingBox())?.height ?? 0)).toBeGreaterThan(40);
});
