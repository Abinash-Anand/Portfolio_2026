import { expect, test } from "@playwright/test";

// Field log (SCHEMA_DRIVEN_ARCHITECTURE.md §8.2), with the fixture's two events: home shows the newest few and links to
// /events; a related project opens its case study; the /events page lists all, newest first.

test("home shows the newest events with a link to all of them", async ({ page }) => {
  await page.goto("/");
  const rows = page.locator("#events .event-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first().locator("time")).toHaveAttribute("datetime", "2025-03-14");
  await expect(rows.first().locator(".evidence-label")).toHaveText("Verified");
  const all = page.locator("#events a.text-link", { hasText: "View all events" });
  // With sheet-rise holds released, as the site's own scrollIntoViewUnheld() does: Field log is held under About.
  await all.evaluate((element) => {
    document.documentElement.classList.add("holds-measuring");
    element.scrollIntoView({ block: "center", behavior: "instant" });
    document.documentElement.classList.remove("holds-measuring");
  });
  await all.click();
  await expect(page).toHaveURL(/\/events$/);
  await expect(page.locator("main h1")).toHaveText("Events");
  await expect(page.locator("main h1")).toBeFocused();
  await expect(page.locator(".event-year")).toHaveText(["2025", "2024"]);
});

test("an event's project link opens that case study over the events page", async ({ page }) => {
  await page.goto("/events");
  const link = page.locator(".event-outcome a", { hasText: "Northstar" });
  await link.click();
  await expect(page.locator(".overlay.open")).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/northstar$/);
  await expect(page.locator("main h1")).toHaveText("Events");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/events$/);
});

test("external event links open in a new tab", async ({ page }) => {
  await page.goto("/events");
  await expect(page.locator(".event-outcome a", { hasText: "Results" })).toHaveAttribute("target", "_blank");
  await expect(page.locator(".event-outcome a", { hasText: "Results" })).toHaveAttribute("rel", /noopener/);
});
