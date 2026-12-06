import { expect, test } from "@playwright/test";

// A first visit to a section link (/#experience) lands on that section, even though block views load on demand
// (src/registry/lazy.tsx, makeoverTaskList.md M1.10). Headless Chromium, not a physical device.

for (const section of ["experience", "stack", "about", "contact"]) {
  test(`/#${section} lands on its section`, async ({ page }) => {
    await page.goto(`/#${section}`);
    await expect.poll(() => page.evaluate((id) => Math.round(document.getElementById(id)?.getBoundingClientRect().top ?? 99999), section), { timeout: 5000 }).toBeLessThanOrEqual(1);
    expect(await page.evaluate((id) => Math.round(document.getElementById(id)!.getBoundingClientRect().top), section)).toBeGreaterThanOrEqual(-1);
  });
}

test("a visitor who scrolls first is not pulled back", async ({ page }) => {
  await page.goto("/#contact");
  await page.waitForTimeout(100);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(600);
  const after = await page.evaluate(() => scrollY);
  await page.waitForTimeout(3500);
  expect(Math.abs((await page.evaluate(() => scrollY)) - after)).toBeLessThan(2);
});
