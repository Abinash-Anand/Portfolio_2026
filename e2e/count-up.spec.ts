import { expect, test } from "@playwright/test";

// Count-up numbers (makeoverTaskList.md M1.7): they count once when seen and end on the exact text; screen readers get
// only the final text; reduced motion shows it at once. Headless Chromium, not a physical device.

test("a result counts up to its exact value and is read as the final text", async ({ page }) => {
  await page.goto("/projects/code-sentinel");
  const number = page.locator(".overlay.open .cs-results b").first();
  const final = (await number.locator(".visually-hidden").textContent())!;
  await expect(number.locator(".count-up-digits")).toHaveAttribute("aria-hidden", "true");
  await number.scrollIntoViewIfNeeded();
  await expect(number.locator(".count-up-digits")).toHaveText(final, { timeout: 4000 });
  expect(await number.evaluate((element) => (element as HTMLElement).innerText)).toContain(final);
});

test("with reduced motion the final value shows at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/code-sentinel");
  const numbers = page.locator(".overlay.open .cs-results b");
  await expect(numbers.first()).toBeAttached();
  for (const number of await numbers.all()) await expect(number.locator(".count-up-digits")).toHaveText((await number.locator(".visually-hidden").textContent())!);
});
