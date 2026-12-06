import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

// Videos on the site (docs/redesign/MEDIA.md §3): silent loops that show their poster first, play only while on
// screen, never with reduced motion, and offer no download. The fixture's clip is served by the test (as R2 would).
// Simulated input only, headless Chromium.

const clip = readFileSync(resolve("e2e/fixtures/clip.mp4"));
const overlay = (page: Page) => page.locator(".overlay.open");
const serveClip = (page: Page) => page.route("https://media.fixture.test/**", (route) => route.fulfill({ status: 200, contentType: "video/mp4", body: clip }));
const playing = (video: import("@playwright/test").Locator) => video.evaluate((element: HTMLVideoElement) => !element.paused && element.currentTime > 0);

test("an event's video plays in the preview and the event cover; a moment's plane shows its poster", async ({ page }, info) => {
  await serveClip(page);
  if (info.project.name === "desktop") {
    await page.goto("/events");
    const row = page.locator(".event-title-link", { hasText: "Stream Hack 2025" });
    const box = (await row.boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + 5);
    await page.mouse.move(box.x + 20, box.y + 8);
    const preview = page.locator(".preview-card video.preview-media");
    await expect(preview).toHaveAttribute("poster", "/images/portrait.jpg");
    await expect.poll(() => playing(preview)).toBe(true);
  }
  await page.goto("/events/stream-hack-2025");
  const cover = overlay(page).locator("video.cs-cover-image");
  await expect(cover).toHaveAccessibleName("Fixture clip of the venue");
  await expect(cover).toHaveAttribute("controlslist", /nodownload/);
  await expect(cover).not.toHaveAttribute("controls", /.*/);
  await expect(cover).toHaveAttribute("width", "320");
  await expect.poll(() => cover.evaluate((video: HTMLVideoElement) => video.muted && video.loop)).toBe(true);
  await expect.poll(() => playing(cover)).toBe(true);
  expect(await cover.evaluate((video) => !video.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })))).toBe(true);
  await expect(overlay(page).locator(".cs-plane").first().locator("img.cs-plane-photo")).toHaveAttribute("src", "/images/portrait.jpg");
});

test("with reduced motion a video keeps its poster and does not load", async ({ page }) => {
  await serveClip(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/events/stream-hack-2025");
  const cover = overlay(page).locator("video.cs-cover-image");
  await expect(cover).toHaveAttribute("poster", "/images/portrait.jpg");
  await page.waitForTimeout(600);
  expect(await cover.evaluate((video: HTMLVideoElement) => ({ paused: video.paused, state: video.readyState }))).toEqual({ paused: true, state: 0 });
});

test("a project's uploaded video plays on the case-study cover", async ({ page }) => {
  await serveClip(page);
  await page.goto("/projects/vc-brain");
  const cover = overlay(page).locator("video.cs-cover-image");
  await expect(cover).toHaveAccessibleName("Fixture clip of the VC Brain demo");
  await expect.poll(() => playing(cover)).toBe(true);
});

test("an ambient cover has one pause button that works by mouse and keyboard and stays paused (M0.2)", async ({ page }) => {
  await serveClip(page);
  await page.goto("/events/stream-hack-2025");
  const cover = overlay(page).locator("video.cs-cover-image");
  const toggle = overlay(page).locator(".ambient-video:has(video.cs-cover-image)").getByRole("button", { name: "Pause video" });
  await expect.poll(() => playing(cover)).toBe(true);
  const box = (await toggle.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => cover.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => cover.evaluate((video: HTMLVideoElement) => video.paused)).toBe(false);
  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(400);
  expect(await cover.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
});

test("with reduced motion an ambient cover shows no pause button (nothing moves)", async ({ page }) => {
  await serveClip(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/events/stream-hack-2025");
  await expect(overlay(page).locator("video.cs-cover-image")).toBeVisible();
  await expect(overlay(page).getByRole("button", { name: "Pause video" })).toHaveCount(0);
});
