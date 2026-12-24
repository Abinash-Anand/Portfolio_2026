import { expect, test } from "@playwright/test";

// Event pages (redesign SPEC §2.1 events, §2.5): the Field log title opens the event over the list, with a contents
// index, the moments as a stack beside their chapters, the outcome and the related project. Simulated input only.

const overlay = (page: import("@playwright/test").Page) => page.locator(".overlay.open");

test("an event opens from its Field log title with its moments, outcome and related project", async ({ page }) => {
  await page.goto("/events");
  await page.locator(".event-title-link", { hasText: "Stream Hack 2025" }).click();
  await expect(page).toHaveURL(/\/events\/stream-hack-2025$/);
  await expect(overlay(page).locator(".detail-title")).toHaveText("Stream Hack 2025");
  await expect(overlay(page).locator(".cs-index a").first()).toBeAttached();
  const index = await overlay(page).locator(".cs-index a").evaluateAll((links) => links.map((link) => (link as HTMLElement).dataset.to));
  expect(index).toContain("moments");
  expect(index).toContain("moment-0");
  await expect(overlay(page).locator(".cs-plane")).toHaveCount(2);
  await expect(overlay(page).locator(".cs-plane").first()).toHaveAccessibleName("Day 1 Kickoff");
  await overlay(page).locator(".cs-plane").nth(1).evaluate((plane: HTMLElement) => plane.click());
  await expect(overlay(page).locator('[data-part="moment-1"]')).toBeFocused();
});

test("closing an event returns to the Field log; an unknown event falls back to it", async ({ page }) => {
  await page.goto("/events");
  await page.locator(".event-title-link").first().click();
  await expect(overlay(page)).toBeVisible();
  await overlay(page).getByRole("button", { name: /close/i }).click();
  await expect(overlay(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/events$/);
  await page.goto("/events/no-such-event");
  await expect(page).toHaveURL(/\/events$/);
});

test("the related project opens its case study from the event page", async ({ page }) => {
  await page.goto("/events/stream-hack-2025");
  const related = overlay(page).locator('[data-part="related"] a');
  await expect(related).toHaveAttribute("href", "/projects/northstar");
  await related.click();
  await expect(page).toHaveURL(/\/projects\/northstar$/);
  await expect(overlay(page).locator(".detail-title")).toHaveText("Northstar");
});

test("an event card in the home Work strip opens the event, and closing returns home (M0.1)", async ({ page }) => {
  await page.goto("/");
  // Field log left home (owner review 2026-12-24): events follow the products in the Work strip.
  await page.waitForFunction(() => !!document.querySelector(".project-curve-block[data-ready]"));
  const events = page.locator(".project-curve-source button", { hasText: "Events" });
  await events.evaluate((element) => {
    document.documentElement.classList.add("holds-measuring");
    element.scrollIntoView({ block: "center", behavior: "instant" });
    document.documentElement.classList.remove("holds-measuring");
  });
  await events.click();
  const title = page.locator('.project-scene.project-panel[data-kind="event"]:is([data-current], .project-curve-card) .project-scene-title a').first();
  await expect(title).toBeVisible();
  await title.click();
  await expect(page).toHaveURL(/\/events\/[a-z0-9-]+$/);
  await expect(overlay(page).locator(".detail-title")).toBeVisible();
  await overlay(page).getByRole("button", { name: /close/i }).click();
  await expect(page).toHaveURL(/\/$/);
});
