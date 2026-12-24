import { expect, test } from "@playwright/test";
import { untilStill } from "./settle";

// "How I engineer" (B07A, makeoverTaskList.md M2.6): pick a discipline and the panel shows its evidence cards, each
// opening the case study it names; the buttons expose aria-pressed; projects only tagged show "evidence to come".
// The section lives on /about (the owner took it off the home page on 2026-12-23).
// Simulated input in headless Chromium, not a physical device.

test("picking a discipline shows its evidence, and a card opens the case study", async ({ page }) => {
  await page.goto("/about");
  const buttons = page.locator(".engineering-discipline");
  await expect(buttons.first()).toBeAttached();
  // Views above load on demand and change the page height; scroll once they have all rendered.
  await expect(page.locator(".lazy-view-placeholder")).toHaveCount(0);
  // Late images above would shift the steps under the middle line and let scroll pick another discipline.
  await page.waitForLoadState("networkidle");
  await buttons.first().evaluate((element) => element.closest(".engineering")!.scrollIntoView({ block: "start", behavior: "instant" }));
  // Scrolling picks a discipline (an IntersectionObserver while the stage is pinned), and the buttons resize as the
  // pick changes. Click only once they hold still: a click that finds its button resizing retries with forced scrolls,
  // which move the steps and let scroll pick another discipline under the test (CI flake, 2026-12-24).
  await untilStill(page.locator(".engineering-disciplines"));
  // Pick a discipline that has written evidence.
  const withEvidence = page.locator(".engineering-discipline", { has: page.locator(".engineering-discipline-count:not(:empty)") }).first();
  await withEvidence.click();
  await expect(withEvidence).toHaveAttribute("aria-pressed", "true");
  expect(await buttons.evaluateAll((all) => all.filter((button) => button.getAttribute("aria-pressed") === "true").length)).toBe(1);
  const label = (await withEvidence.locator(".engineering-discipline-label").textContent())!;
  await expect(page.locator(".engineering-panel h3")).toHaveText(label);
  const card = page.locator(".engineering-card").first();
  await expect(card.locator(".evidence-label")).toBeVisible();
  const href = await card.getAttribute("href");
  expect(href).toMatch(/^\/projects\/[a-z0-9-]+$/);
  // Opened from the keyboard: inside the pinned stage a pointer click waits for the card to hold still, which the
  // scroll-driven discipline picker does not guarantee (the long-standing flake of this test).
  // Focus without scrolling: a focus scroll would move the steps and let scroll pick another discipline.
  await card.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));
  await page.keyboard.press("Enter");
  await expect(page.locator(".overlay.open")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await page.keyboard.press("Escape");
  await expect(page.locator(".overlay.open")).toHaveCount(0);
});

test("a discipline without written evidence says so, and the buttons work by keyboard", async ({ page }) => {
  await page.goto("/about");
  const empty = page.locator(".engineering-discipline", { has: page.locator(".engineering-discipline-count:empty") }).first();
  test.skip(!(await empty.count()), "every discipline has evidence in this content");
  await empty.focus();
  await page.keyboard.press("Enter");
  await expect(empty).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".engineering-to-come")).toBeVisible();
  await expect(page.locator(".engineering-card")).toHaveCount(0);
});

test("reduced motion: the section is fully visible and still switches", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/about");
  await page.evaluate(() => document.querySelector(".engineering")?.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator(".engineering .engineering-disciplines")).toBeVisible();
  const second = page.locator(".engineering-discipline").nth(1);
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await context.close();
});
