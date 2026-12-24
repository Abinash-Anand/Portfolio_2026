import { expect, test } from "@playwright/test";

// The Experience and Services details share DetailOverlay with projects but are not routed: opening and closing them
// must keep working exactly as before and must never touch the URL.

// Home lost the capability rows to How I engineer on 2026-12-24 (designTaskList.md DS2): they open on /contact. Experience
// opens from the fold's card, or from the list where the fold does not run (no WebGL, reduced motion, short screens).
for (const [name, opener, path] of [["Services", ".service-row", "/contact"], ["Experience", ".experience-fold-frame:visible, .experience-panel-expand", "/"]] as const) {
  test(`${name} detail opens and closes without changing the URL`, async ({ page }) => {
    await page.goto(path);
    const trigger = page.locator(`${opener}:visible`).first();
    await trigger.evaluate((element) => element.scrollIntoView({ behavior: "instant", block: "center" }));
    await trigger.click();
    await expect(page.locator(".overlay.open")).toBeVisible();
    await expect(page.locator("body")).toHaveClass(/overlay-open/);
    expect(new URL(page.url()).pathname).toBe(path);
    await page.keyboard.press("Escape");
    await expect(page.locator(".overlay.open")).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveClass(/overlay-open/);
    expect(new URL(page.url()).pathname).toBe(path);
  });
}

test("an open detail keeps keyboard focus inside the dialog, and its text can be scrolled by keyboard", async ({ page }) => {
  await page.goto("/");
  const trigger = page.locator(".experience-fold-frame:visible, .experience-panel-expand:visible").first();
  await trigger.evaluate((element) => element.scrollIntoView({ behavior: "instant", block: "center" }));
  await trigger.click();
  await expect(page.locator(".overlay.open button.close")).toBeFocused();
  for (let index = 0; index < 6; index++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest(".overlay.open"))).toBe(true);
  }
  for (let index = 0; index < 6; index++) {
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest(".overlay.open"))).toBe(true);
  }
  await expect(page.locator(".overlay.open .overlay-scroll")).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("pages reflow at 320 px (400% zoom) without horizontal scrolling", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await context.newPage();
  for (const path of ["/", "/projects", "/experience", "/about", "/contact", "/events", "/no-such-page"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
  await context.close();
});
