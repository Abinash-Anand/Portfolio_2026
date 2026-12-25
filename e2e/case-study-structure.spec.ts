import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

// Case-study structure (owner, 2026-12-25): the cover's fact sheet, the media stage's tabs (Walkthrough, Screens,
// Photos), the walkthrough's chapter buttons, the numbered parts, and the play button kept off the poster's middle.
// Headless Chromium, simulated keyboard and mouse; not a physical device.

const clip = readFileSync(resolve("e2e/fixtures/clip.mp4"));
const serve = (page: Page) => page.route("https://media.fixture.test/**", (route) =>
  route.fulfill({ status: 200, contentType: route.request().url().endsWith(".vtt") ? "text/vtt" : "video/mp4", body: route.request().url().endsWith(".vtt") ? "WEBVTT\n" : clip, headers: { "access-control-allow-origin": "*" } }));
const overlay = (page: Page) => page.locator(".overlay.open");

test("the fact sheet sits beside the title when there is no cover visual", async ({ page }) => {
  await page.goto("/projects/northstar");
  const facts = overlay(page).locator(".cs-cover .cs-facts");
  await expect(facts.locator("dt")).toHaveText(["Status", "Team", "Built in"]);
  await expect(facts.locator("dd")).toHaveText(["Prototype", "Two people", "Six weeks"]);
});

test("the media stage has a tab per kind of media; arrow keys move between them", async ({ page }) => {
  await serve(page);
  await page.goto("/projects/facility-importer");
  const tabs = overlay(page).getByRole("tablist").getByRole("tab");
  await expect(tabs).toHaveText(["Walkthrough", "Screens", "Photos"]);
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await expect(overlay(page).getByRole("tabpanel").locator(".walkthrough-poster")).toBeVisible();
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  const panel = overlay(page).getByRole("tabpanel");
  await expect(panel.locator("figure img")).toHaveCount(2);
  await expect(panel.locator("figcaption")).toHaveText(["The import screen"]);
  await page.keyboard.press("End");
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await expect(panel.locator("figcaption")).toHaveText(["Demo day"]);
  await page.keyboard.press("ArrowRight");
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
});

test("a chapter button starts the walkthrough at that chapter and shows it as current", async ({ page }) => {
  await serve(page);
  await page.goto("/projects/facility-importer");
  const chapters = overlay(page).getByRole("list", { name: "Chapters" }).getByRole("button");
  await expect(chapters).toHaveText(["0:00Open the dashboard", "0:01Import a file"]);
  await chapters.nth(1).click();
  const video = overlay(page).locator("video.walkthrough-video");
  // Generous timeout: with the whole suite running in parallel, the clip can take a while to load its metadata.
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime), { timeout: 15_000 }).toBeGreaterThanOrEqual(1);
  await expect(chapters.nth(1)).toHaveAttribute("aria-current", "true");
});

test("the play button sits in the poster's corner, not over its middle; its name has no stray alt text", async ({ page }) => {
  await serve(page);
  await page.goto("/projects/facility-importer");
  const frame = await overlay(page).locator(".walkthrough-frame").boundingBox();
  const cta = await overlay(page).locator(".walkthrough-cta").boundingBox();
  expect(cta!.y + cta!.height).toBeGreaterThan(frame!.y + frame!.height * 0.75);
  expect(cta!.x).toBeLessThan(frame!.x + frame!.width * 0.25);
  await expect(overlay(page).locator(".walkthrough-start")).toHaveAccessibleName("Watch the walkthrough · 1:40");
});

test("parts are numbered in the contents and above each title, without changing their names", async ({ page }) => {
  await page.goto("/projects/code-sentinel");
  const first = overlay(page).locator(".cs-index a").first();
  await expect(first.locator(".cs-index-number")).toHaveText("01");
  await expect(overlay(page).locator(".cs-part").first().locator(".cs-part-number")).toHaveText("01");
  await expect(overlay(page).getByRole("navigation", { name: "Contents" }).getByRole("link").first()).toHaveAccessibleName(/^[A-Z]/);
});

// Phase 2: diagrams drawn by the site (fixture northstar: rows by tier, a "Data plane" group, a sequence).
test("diagram tabs: boxes on rows with a group; selecting a box names what it talks to; arrow keys move between rows", async ({ page }) => {
  await page.goto("/projects/northstar");
  const tabs = overlay(page).locator(".dg-tabs").getByRole("tab");
  await expect(tabs).toHaveText(["System", "One event"]);
  const diagram = overlay(page).locator(".cs-diagram");
  await expect(diagram.locator(".dg-row")).toHaveCount(4);
  await expect(diagram.getByRole("group", { name: "Data plane" }).getByRole("button")).toHaveText(["Kafka", "Event store"]);
  const gateway = diagram.getByRole("button", { name: "gRPC gateway" });
  await gateway.click();
  await expect(gateway).toHaveAttribute("aria-pressed", "true");
  const detail = diagram.locator(".dg-detail");
  await expect(detail.locator("h4")).toHaveText("gRPC gateway");
  await expect(detail).toContainText("Kafka (publish)");
  await expect(detail).toContainText("Go service (gRPC)");
  await expect(diagram.getByRole("button", { name: "Kafka" })).toHaveClass(/is-linked/);
  await page.keyboard.press("ArrowDown");
  await expect(diagram.getByRole("button", { name: "Kafka" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(diagram.getByRole("button", { name: "Event store" })).toBeFocused();
  await expect(detail.locator("h4")).toHaveText("Event store");
});

test("the As text view lists every box with what it talks to", async ({ page }) => {
  await page.goto("/projects/northstar");
  const diagram = overlay(page).locator(".cs-diagram");
  await diagram.getByRole("button", { name: "As text" }).click();
  await expect(diagram.getByRole("button", { name: "As text" })).toHaveAttribute("aria-pressed", "true");
  const items = diagram.locator(".dg-text li");
  await expect(items).toHaveCount(5);
  await expect(items.nth(1)).toContainText("gRPC gateway · Normalizes events onto one schema");
  await expect(items.nth(1)).toContainText("Kafka (publish)");
});

test("a sequence is numbered messages; each is read as one sentence and shows its note when selected", async ({ page }) => {
  await page.goto("/projects/northstar");
  await overlay(page).locator(".dg-tabs").getByRole("tab", { name: "One event" }).click();
  const steps = overlay(page).locator(".cs-sequence .sq-step");
  await expect(steps).toHaveCount(4);
  await expect(steps.first()).toHaveAccessibleName("1. Go service → gRPC gateway: Send event");
  await steps.first().click();
  await expect(overlay(page).locator(".cs-sequence .dg-detail")).toContainText("Native format, over gRPC.");
  await page.keyboard.press("End");
  await expect(steps.nth(3)).toBeFocused();
  await expect(steps.nth(3).locator(".sq-bar")).toHaveClass(/is-back/);
});
