import { expect, test } from "@playwright/test";

// Engineering stack (B06, makeoverTaskList.md M2.5): filter chips keep one category in front, the "used in" card names
// the projects behind the tile in focus and links them. Simulated input in headless Chromium, not a physical device.

test("a filter chip keeps its category in front and steps the rest back", async ({ page }) => {
  await page.goto("/");
  const chips = page.locator(".stack-chip");
  await chips.first().scrollIntoViewIfNeeded();
  await expect(chips.first()).toHaveAttribute("aria-pressed", "true");
  const chip = chips.nth(1);
  const category = (await chip.textContent())!.split("·")[0]!.trim();
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  const inside = page.locator(`.stack-tile[data-category="${category}"]`);
  const outside = page.locator(`.stack-tile:not([data-category="${category}"])`);
  await expect(inside.first()).toHaveAttribute("data-emphasis", "category");
  await expect(outside.first()).toHaveAttribute("data-emphasis", "filtered");
  await expect.poll(() => outside.first().locator("button").evaluate((button) => Number(getComputedStyle(button).opacity))).toBeLessThan(0.35);
  await chips.first().click();
  await expect(outside.first()).not.toHaveAttribute("data-emphasis", "filtered");
});

test("focusing or tapping a tile names the projects that use it, linked to their case studies", async ({ page }, info) => {
  await page.goto("/");
  const tile = page.locator(".stack-tile button", { hasText: "TypeScript" }).first();
  await tile.scrollIntoViewIfNeeded();
  if (info.project.name === "mobile") await tile.tap(); else await tile.focus();
  const card = page.locator(".stack-used");
  await expect(card.locator(".stack-used-name")).toHaveText("TypeScript");
  const link = card.locator("a").first();
  await expect(link).toHaveAttribute("href", /^\/projects\/[a-z0-9-]+$/);
  await link.click();
  await expect(page.locator(".overlay.open")).toBeVisible();
});
