import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

// Walkthrough video (docs/redesign/MEDIA.md): poster first, nothing downloaded until the visitor presses play, then the
// native player with controls, focused, never autoplaying or looping; captions as a track the viewer can turn on.
// The fixture clip and captions are served by the test from another host (as R2 would, with CORS). Headless Chromium.

const clip = readFileSync(resolve("e2e/fixtures/clip.mp4"));
const captions = "WEBVTT\n\n00:00.000 --> 00:02.000\nOpen the dashboard\n";

async function serve(page: Page) {
  const requested: string[] = [];
  await page.route("https://media.fixture.test/**", (route) => {
    const url = route.request().url();
    requested.push(url);
    const vtt = url.endsWith(".vtt");
    return route.fulfill({ status: 200, contentType: vtt ? "text/vtt" : "video/mp4", body: vtt ? captions : clip, headers: { "access-control-allow-origin": "*" } });
  });
  return requested;
}

test("a project's walkthrough shows its poster, loads nothing until pressed, then plays with controls and captions", async ({ page }) => {
  const requested = await serve(page);
  await page.goto("/projects/vc-brain");
  const section = page.locator(".overlay.open .walkthrough");
  await expect(section.locator(".walkthrough-title")).toHaveText("Watch the walkthrough");
  await expect(section.locator("video")).toHaveCount(0);
  await expect(section.locator(".walkthrough-poster")).toHaveAttribute("src", "/images/portrait.jpg");
  expect(requested.some((url) => url.includes("walkthrough"))).toBe(false);
  // Keyboard: the play button is a real button; Enter starts the player and focus moves to it.
  const start = section.getByRole("button", { name: /Watch the walkthrough/ });
  await start.focus();
  await page.keyboard.press("Enter");
  const video = section.locator("video.walkthrough-video");
  await expect(video).toBeFocused();
  await expect(video).toHaveJSProperty("controls", true);
  await expect(video).toHaveJSProperty("loop", false);
  await expect(video).toHaveJSProperty("autoplay", false);
  await expect(video.locator("track")).toHaveAttribute("kind", "captions");
  await expect(video.locator("track")).toHaveAttribute("label", "Captions");
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime > 0)).toBe(true);
  expect(requested.some((url) => url.endsWith("walkthrough.mp4"))).toBe(true);
});

test("an event's walkthrough plays when pressed; pages without one show no walkthrough", async ({ page }) => {
  await serve(page);
  await page.goto("/events/stream-hack-2025");
  const section = page.locator(".overlay.open .walkthrough");
  await section.getByRole("button", { name: /Watch the walkthrough/ }).click();
  await expect(section.locator("video.walkthrough-video")).toHaveJSProperty("controls", true);
  await expect(section.locator("track")).toHaveCount(0);
  await page.goto("/projects/northstar");
  await expect(page.locator(".overlay.open")).toBeVisible();
  await expect(page.locator(".walkthrough")).toHaveCount(0);
});
