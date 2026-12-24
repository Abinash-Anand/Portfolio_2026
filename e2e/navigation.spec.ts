import { expect, test } from "@playwright/test";

// Navigation (B01, makeoverTaskList.md M1.11): translucent once scrolled, the section in view named next to the
// wordmark, the progress line under the bar; on phones a 44 px MENU button opens the links and works by keyboard.
// Simulated input in headless Chromium, not a physical device.

test("the bar names the section in view and its progress line sits under it", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the section name shows on wider screens");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".nav-section")).toHaveCount(0);
  for (const id of ["experience", "engineering"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.evaluate((section) => document.getElementById(section)!.scrollIntoView({ behavior: "instant" }), id);
    const eyebrow = (await page.locator(`#${id} .section-kicker > span`).last().textContent())!.trim();
    await expect(page.locator(".nav-section")).toHaveText(eyebrow);
  }
  await expect(page.locator(".nav")).toHaveClass(/nav--scrolled/);
  const bar = (await page.locator(".nav").boundingBox())!;
  const line = (await page.locator(".scroll-progress").boundingBox())!;
  expect(Math.round(line.y)).toBe(Math.round(bar.y + bar.height));
});

test("on a phone the MENU button opens the links, by keyboard too, and Escape closes it", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phone layout");
  await page.goto("/");
  const button = page.locator(".nav-menu");
  await expect(button).toBeVisible();
  const box = (await button.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator(".nav nav a").first()).toBeHidden();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".nav nav a").first()).toBeFocused();
  await expect(page.locator(".nav-menu-contact")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toBeFocused();
  await button.click();
  await page.locator(".nav nav a", { hasText: /experience/i }).click();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById("experience")!.getBoundingClientRect().top))).toBeLessThan(120);
});
