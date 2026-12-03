import { expect, test } from "@playwright/test";

// The Experience and Services details share DetailOverlay with projects but are not routed: opening and closing them
// must keep working exactly as before and must never touch the URL.

for (const [name, opener] of [["Services", ".service-row"], ["Experience", ".experience-panel-expand"]] as const) {
  test(`${name} detail opens and closes without changing the URL`, async ({ page }) => {
    await page.goto("/");
    const trigger = page.locator(opener).first();
    await trigger.evaluate((element) => element.scrollIntoView({ behavior: "instant", block: "center" }));
    await trigger.click();
    await expect(page.locator(".overlay.open")).toBeVisible();
    await expect(page.locator("body")).toHaveClass(/overlay-open/);
    expect(new URL(page.url()).pathname).toBe("/");
    await page.keyboard.press("Escape");
    await expect(page.locator(".overlay.open")).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveClass(/overlay-open/);
    expect(new URL(page.url()).pathname).toBe("/");
  });
}
