import { expect, test, type Page } from "@playwright/test";

// Project case-study routes: the URL decides which project the shared DetailOverlay shows. These checks pin the
// overlay lifecycle (open, Close, Escape, Back/Forward, body lock, focus return) to the URL in both directions.

const overlay = (page: Page) => page.locator(".overlay.open");
// Home shows one pinned scene per project (M2.2); its title is the link.
const row = (page: Page, title: string) => page.locator(".project-scene-title a", { hasText: title }).first();
const path = (page: Page) => new URL(page.url()).pathname + new URL(page.url()).hash;

function collectErrors(page: Page) {
  // The fixture's films live on a test host (as R2 would serve them); project scene cards play them on phones.
  void page.route("https://media.fixture.test/**", (route) => route.fulfill({ status: 200, contentType: "video/mp4", body: Buffer.alloc(0) }));
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  return errors;
}

/** The page uses smooth anchor scrolling; jump instantly so a click never lands mid-scroll. */
async function showRow(page: Page, title: string) {
  await page.evaluate(() => document.querySelector("#work")?.scrollIntoView({ behavior: "instant" }));
  // The curved strip settles on carousel or grid (no WebGL) after it loads; find the title only then.
  await page.locator(".project-scenes").first().waitFor();
  await page.waitForFunction(() => !document.querySelector(".project-curve-block") || !!document.querySelector(".project-curve-block[data-ready]"));
  const target = row(page, title);
  await target.evaluate((element) => {
    // Pinned per-project scene: 30 % into its pin, where the title has slid in. Dolly (cinematic pass): the scroll that
    // centres this panel; the track's travel is eased with smoothstep, so invert it.
    // Curved strip (owner choice, 2026-12-24): one caption per product; scroll the pin to that card (whole cards sit at
    // whole steps of the pin), or off the pin focus the caption, which brings its card to the centre.
    const curve = element.closest(".project-curve") as HTMLElement | null;
    if (curve) {
      const index = Number(element.closest("[data-index]")!.getAttribute("data-index"));
      const count = curve.querySelectorAll(".project-curve-captions > li").length;
      if (getComputedStyle(curve.querySelector(".pinned-stage")!).position === "sticky") {
        // Measured with sheet-rise holds released, as the site's own pageTop() does: a held section reports where it is stuck.
        document.documentElement.classList.add("holds-measuring");
        const top = curve.getBoundingClientRect().top + scrollY;
        document.documentElement.classList.remove("holds-measuring");
        scrollTo({ top: top + (curve.offsetHeight - innerHeight) * (index / Math.max(1, count - 1)), behavior: "instant" });
      } else {
        curve.scrollIntoView({ block: "start", behavior: "instant" });
        (element as HTMLElement).focus();
      }
      return;
    }
    const dolly = element.closest(".project-dolly") as HTMLElement | null;
    if (dolly && getComputedStyle(dolly.querySelector(".project-dolly-track")!).position !== "absolute") {
      element.scrollIntoView({ block: "center", behavior: "instant" });
      return;
    }
    if (dolly) {
      const panels = [...dolly.querySelectorAll(".project-panel")];
      const target = panels.indexOf(element.closest(".project-panel")!) / Math.max(1, panels.length - 1);
      let low = 0, high = 1;
      for (let step = 0; step < 30; step++) { const mid = (low + high) / 2; if (mid * mid * (3 - 2 * mid) < target) low = mid; else high = mid; }
      const top = dolly.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + (dolly.offsetHeight - innerHeight) * low, behavior: "instant" });
      return;
    }
    const scene = element.closest(".project-scene") as HTMLElement;
    const top = scene.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (scene.offsetHeight - innerHeight) * 0.3, behavior: "instant" });
  });
  await expect(target).toBeInViewport({ ratio: 0.9 });
  // Curved strip: the captions are stacked and only the centre card's takes the pointer. Click once the strip has
  // brought this card there; a click before that is caught by the stage, and Playwright's retry scrolls the page
  // (the scroll-restore flake on CI, 2026-12-24).
  if (await target.evaluate((element) => !!element.closest(".project-curve-captions"))) {
    await expect(target.locator("xpath=ancestor::li[1]")).toHaveAttribute("data-current", "");
  }
  return target;
}

async function openFromIndex(page: Page, title: string) {
  await page.goto("/");
  await (await showRow(page, title)).click();
  await expect(overlay(page)).toBeVisible();
}

test("a row click opens the project at its own URL and Escape returns to the index where it was", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  const target = await showRow(page, "Northstar");
  const scrollBefore = await page.evaluate(() => scrollY);
  await target.click();
  await expect(page).toHaveURL(/\/projects\/northstar$/);
  await expect(overlay(page).locator(".detail-title")).toHaveText("Northstar");
  await expect(page.locator("body")).toHaveClass(/overlay-open/);
  await expect(page).toHaveTitle(/^Northstar — /);
  // Phase 1a: a project with a case-study graph shows it once, without the narrative strip.
  await expect(overlay(page).locator(".cs-diagram")).toHaveCount(1);
  await expect(overlay(page).locator(".architecture-flow")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  await expect(page.locator("body")).not.toHaveClass(/overlay-open/);
  expect(await page.evaluate(() => scrollY)).toBe(scrollBefore);
  await expect(target).toBeFocused();
  expect(errors).toEqual([]);
});

test("Escape leaves the curved strip where it was, also between two cards", async ({ page }) => {
  await page.goto("/");
  const target = await showRow(page, "Northstar");
  // A third of the way to the next card: Northstar is still the centre card, but the scroll is not at its whole step.
  const offset = await target.evaluate((element) => {
    const curve = element.closest(".project-curve") as HTMLElement | null;
    if (!curve || getComputedStyle(curve.querySelector(".pinned-stage")!).position !== "sticky") return 0;
    const count = curve.querySelectorAll(".project-curve-captions > li").length;
    return Math.round(((curve.offsetHeight - innerHeight) / Math.max(1, count - 1)) / 3);
  });
  test.skip(!offset, "the curved strip is not pinned here");
  await page.evaluate((by) => scrollBy({ top: by, behavior: "instant" }), offset);
  await expect(target.locator("xpath=ancestor::li[1]")).toHaveAttribute("data-current", "");
  const before = await page.evaluate(() => scrollY);
  await target.click();
  // The overlay moves focus to Close once it has opened; Escape then hands it back to the caption.
  await expect(overlay(page).getByRole("button", { name: /close/i })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  await expect(target).toBeFocused();
  // The focus that comes back to the caption must not glide the page to the card's whole step; a glide would start
  // within a frame or two of the focus, so watch 30 frames.
  const after = await page.evaluate(() => new Promise<number>((done) => {
    let frames = 0;
    const tick = () => (++frames < 30 ? requestAnimationFrame(tick) : done(scrollY));
    requestAnimationFrame(tick);
  }));
  expect(after).toBe(before);
});

test("Back closes, Forward reopens, Close goes back exactly one entry", async ({ page }) => {
  await openFromIndex(page, "Code Sentinel");
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
  await page.goBack();
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  await page.goForward();
  await expect(overlay(page).locator(".detail-title")).toHaveText("Code Sentinel");
  await overlay(page).getByRole("button", { name: /close/i }).click();
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
});

test("closing twice in a row never leaves the site", async ({ page }) => {
  await openFromIndex(page, "Code Sentinel");
  const origin = new URL(page.url()).origin;
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await expect(overlay(page)).toHaveCount(0);
  expect(new URL(page.url()).origin).toBe(origin);
  expect(path(page)).toBe("/");
});

test("a direct link loads the project, survives refresh, and closing returns to its first home source", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/projects/northstar");
  await expect(overlay(page).locator(".detail-title")).toHaveText("Northstar");
  await page.reload();
  await expect(overlay(page).locator(".detail-title")).toHaveText("Northstar");
  await expect(page).toHaveTitle(/^Northstar — /);
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  await expect(page).toHaveTitle(/ · /, { timeout: 2_000 });
  expect(await page.title()).not.toMatch(/Northstar/);
  const target = page.locator('a[href="/projects/northstar"]').first();
  await expect(target.locator("xpath=ancestor::*[contains(@class,'project-scene-title')]")).toHaveCount(1);
  await expect(target).toBeInViewport();
  await expect(target).toBeFocused();
  expect(errors).toEqual([]);
});

test("an unknown project URL falls back to the index", async ({ page }) => {
  await page.goto("/projects/does-not-exist");
  await expect(page.locator("#work")).toBeAttached();
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
});

test("modified clicks keep native link behaviour; only a plain click is handled in place", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "modifier clicks are a desktop pointer behaviour");
  await page.goto("/");
  const target = await showRow(page, "Code Sentinel");
  // Whether the app called preventDefault decides whether the browser follows the link (new tab/window) natively.
  // Probed with a window listener that runs after React's handler and then cancels, so this page never navigates.
  const handled = (init: MouseEventInit) => target.evaluate((anchor, init) => {
    let prevented: boolean | null = null;
    addEventListener("click", (event) => { prevented = event.defaultPrevented; event.preventDefault(); }, { once: true });
    anchor.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));
    return prevented;
  }, init);
  for (const modifier of ["ctrlKey", "metaKey", "shiftKey", "altKey"] as const) {
    expect(await handled({ [modifier]: true }), modifier).toBe(false);
  }
  expect(await handled({ button: 1 }), "middle button").toBe(false);
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  expect(await target.getAttribute("href")).toBe("/projects/code-sentinel");
  expect(await handled({})).toBe(true);
  await expect(overlay(page)).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
});

test("hash navigation still works after a project has been opened and closed", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "primary navigation links are hidden at ≤800 px by design");
  await openFromIndex(page, "Code Sentinel");
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  await page.locator(".nav nav a").first().click();
  await expect(page).toHaveURL(/\/#[\w-]+$/);
});

test("reduced motion: open and close still work and content is visible", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await openFromIndex(page, "Northstar");
  await expect(overlay(page).locator(".detail-title")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  await context.close();
});

test("no horizontal overflow on the index or an open project", async ({ page }) => {
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  await page.goto("/");
  expect(await overflow()).toBe(false);
  await page.goto("/projects/northstar");
  await expect(overlay(page)).toBeVisible();
  expect(await overflow()).toBe(false);
});

test("the contents index follows the overlay scroll in both directions and jumps to a part on click", async ({ page }) => {
  await page.goto("/projects/code-sentinel");
  await expect(overlay(page)).toBeVisible();
  const index = overlay(page).locator(".cs-index a");
  await expect(index.first()).toBeAttached();
  const ids = await index.evaluateAll((links) => links.map((link) => (link as HTMLElement).dataset.to!));
  expect(ids.slice(0, 2)).toEqual(["brief", "architecture"]);
  const current = overlay(page).locator('.cs-index a[aria-current="location"]');
  const visit = async (id: string) => {
    await overlay(page).locator(`[data-part="${id}"]`).evaluate((part) => {
      const scroller = part.closest(".overlay-scroll")!;
      scroller.scrollTo({ top: scroller.scrollTop + part.getBoundingClientRect().top - innerHeight * 0.3, behavior: "instant" });
    });
    await expect(current).toHaveAttribute("data-to", id);
  };
  // Parts near the end cannot reach the 40% line; at the end of the scroll the last part in view is current.
  const reachable = await overlay(page).locator("[data-part]").evaluateAll((parts) => {
    const scroller = parts[0]!.closest(".overlay-scroll")!;
    const max = scroller.scrollHeight - scroller.clientHeight;
    return parts.filter((part) => part.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - innerHeight * 0.3 < max - 2).map((part) => (part as HTMLElement).dataset.part!);
  });
  for (const id of [...reachable, ...[...reachable].reverse()]) await visit(id);
  await overlay(page).locator(".overlay-scroll").evaluate((scroller) => scroller.scrollTo({ top: scroller.scrollHeight, behavior: "instant" }));
  await expect(current).toHaveAttribute("data-to", ids.at(-1)!);
  if (await overlay(page).locator(".cs-index a").last().isVisible()) {
    await index.last().click();
    await expect(current).toHaveAttribute("data-to", ids.at(-1)!);
    await expect(overlay(page).locator(`[data-part="${ids.at(-1)}"]`)).toBeFocused();
  }
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
