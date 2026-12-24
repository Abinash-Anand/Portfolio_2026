import { expect, test } from "@playwright/test";

// Exploded stack (redesign SPEC §2.5): one plane per tier, the plane of the chapter being read is active, choosing a
// plane brings its chapter, and with reduced motion the stack is a flat list in reading order. Simulated input only.

const overlay = (page: import("@playwright/test").Page) => page.locator(".overlay.open");
/** The overlay finishes opening (it then moves focus to Close) before anyone reads or scrolls it. */
const opened = async (page: import("@playwright/test").Page) => { await expect(overlay(page).getByRole("button", { name: /close/i })).toBeFocused(); await expect(overlay(page).locator(".cs-plane").first()).toBeAttached(); };

test("each tier is a plane; reading a chapter activates its plane; choosing a plane brings its chapter", async ({ page }) => {
  await page.goto("/projects/code-sentinel");
  await opened(page);
  const planes = overlay(page).locator(".cs-plane");
  await expect(planes).toHaveCount(3);
  await expect(planes.first()).toHaveAccessibleName(/Presentation layer: Review console/);
  await overlay(page).locator('[data-part="backend"]').evaluate((part) => {
    const scroller = part.closest(".overlay-scroll")!;
    scroller.scrollTo({ top: scroller.scrollTop + part.getBoundingClientRect().top - innerHeight * 0.3, behavior: "instant" });
  });
  // Wait until the index has caught up with the scroll and names an architecture chapter.
  await expect.poll(async () => overlay(page).locator(`[data-part="${await overlay(page).locator('.cs-index a[aria-current="location"]').getAttribute("data-to")}"][data-tier]`).count()).toBe(1);
  const current = await overlay(page).locator('.cs-index a[aria-current="location"]').getAttribute("data-to");
  const tier = Number(await overlay(page).locator(`[data-part="${current}"]`).getAttribute("data-tier"));
  await expect(planes.nth(tier)).toHaveAttribute("aria-pressed", "true");
  await expect(overlay(page).locator('.cs-plane[aria-pressed="true"]')).toHaveCount(1);
  // Planes overlap in 3D, so the click is dispatched on the plane itself rather than at screen coordinates.
  await planes.first().evaluate((plane: HTMLElement) => plane.click());
  await expect(overlay(page).locator('[data-part="frontend"]')).toBeFocused();
  await expect(planes.first()).toHaveAttribute("aria-pressed", "true");
  await expect(overlay(page).locator('.cs-index a[data-to="frontend"]')).toHaveAttribute("aria-current", "location");
});

test("planes are reachable and usable from the keyboard", async ({ page }) => {
  await page.goto("/projects/code-sentinel");
  await opened(page);
  const last = overlay(page).locator(".cs-plane").last();
  await last.focus();
  await page.keyboard.press("Enter");
  await expect(overlay(page).locator('[data-part="tier-2"]')).toBeFocused();
});

test("reduced motion: the stack is a flat list, top tier first, nothing transformed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/code-sentinel");
  await opened(page);
  const planes = overlay(page).locator(".cs-plane");
  await expect(planes).toHaveCount(3);
  const boxes = await planes.evaluateAll((nodes) => nodes.map((node) => ({ top: node.getBoundingClientRect().top, transform: getComputedStyle(node).transform, opacity: getComputedStyle(node).opacity })));
  expect(boxes[0]!.top).toBeLessThan(boxes[1]!.top);
  expect(boxes[1]!.top).toBeLessThan(boxes[2]!.top);
  for (const box of boxes) { expect(box.transform).toBe("none"); expect(box.opacity).toBe("1"); }
});

test("opening from a row carries the title into the header, then hands over to the real heading", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/projects");
  await page.evaluate(() => {
    (window as unknown as { seen: number }).seen = 0;
    new MutationObserver(() => { if (document.querySelector(".shared-title")) (window as unknown as { seen: number }).seen += 1; }).observe(document.body, { childList: true });
  });
  await page.locator("a.project-row", { hasText: "Code Sentinel" }).click();
  await expect(overlay(page).locator(".detail-title")).toHaveText("Code Sentinel");
  await expect(page.locator(".shared-title")).toHaveCount(0);
  await expect(overlay(page).locator(".detail-title")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { seen: number }).seen)).toBeGreaterThan(0);
  expect(await page.evaluate(() => "sharedOpen" in document.documentElement.dataset)).toBe(false);
});

test("reduced motion and touch open without the travelling title", async ({ page }, info) => {
  if (info.project.name === "desktop") await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects");
  await page.evaluate(() => {
    (window as unknown as { seen: number }).seen = 0;
    new MutationObserver(() => { if (document.querySelector(".shared-title")) (window as unknown as { seen: number }).seen += 1; }).observe(document.body, { childList: true });
  });
  const row = page.locator("a.project-row", { hasText: "Code Sentinel" });
  if (info.project.name === "mobile") await row.tap(); else await row.click();
  await expect(overlay(page).locator(".detail-title")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { seen: number }).seen)).toBe(0);
});

test("a cover image shows at the top of the case study, with its alt text", async ({ page }) => {
  await page.goto("/projects/code-sentinel");
  const cover = overlay(page).locator(".cs-cover-image");
  await expect(cover).toHaveAttribute("alt", "Fixture cover image");
  await expect(cover).toHaveAttribute("width", "800");
  await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
});

test("cover titles fit their column at 320, 360 and 390 px without breaking words", async ({ browser }) => {
  for (const width of [320, 360, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    for (const path of ["/projects/northstar", "/projects/code-sentinel", "/events/platform-meetup-talk"]) {
      await page.goto(path);
      const title = page.locator(".overlay.open .detail-title");
      await expect(title).toBeVisible();
      const fit = await title.evaluate((element) => {
        // Line boxes of the title's text only (the title may wrap its text in a span that rises in, M3.1).
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const text: DOMRect[] = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(node);
          text.push(...range.getClientRects());
        }
        const box = element.getBoundingClientRect();
        return { right: Math.max(...text.map((rect) => rect.right)), limit: box.right - parseFloat(getComputedStyle(element).paddingRight), lines: new Set(text.map((rect) => Math.round(rect.top))).size, words: (element.textContent ?? "").trim().split(/\s+/).length };
      });
      expect(fit.right, `${path} at ${width}`).toBeLessThanOrEqual(fit.limit + 1);
      expect(fit.lines, `${path} at ${width}: a word was broken`).toBeLessThanOrEqual(fit.words);
    }
    await context.close();
  }
});

test("the title morph takes 450 ms and works from the home scenes; Back and Escape still close (M3.5)", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/");
  await page.evaluate(() => {
    (window as unknown as { durations: number[] }).durations = [];
    new MutationObserver(() => {
      const copy = document.querySelector(".shared-title");
      for (const animation of copy?.getAnimations() ?? []) (window as unknown as { durations: number[] }).durations.push(Number(animation.effect?.getTiming().duration));
    }).observe(document.body, { childList: true, subtree: true, attributes: true });
  });
  // The curved strip settles on carousel or grid (no WebGL) after it loads; find the title only then.
  await page.locator(".project-scenes").first().waitFor();
  await page.waitForFunction(() => !document.querySelector(".project-curve-block") || !!document.querySelector(".project-curve-block[data-ready]"));
  const link = page.locator(".project-scene-title a", { hasText: "Code Sentinel" });
  await link.evaluate((element) => {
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
    scrollTo({ top: scene.getBoundingClientRect().top + scrollY + (scene.offsetHeight - innerHeight) * 0.3, behavior: "instant" });
  });
  // Curved strip: only the centre card's caption takes the pointer; click once the strip has brought this card there.
  if (await link.evaluate((element) => !!element.closest(".project-curve-captions"))) {
    await expect(link.locator("xpath=ancestor::li[1]")).toHaveAttribute("data-current", "");
  }
  await link.click();
  await expect(overlay(page).locator(".detail-title")).toHaveText("Code Sentinel");
  await expect(page.locator(".shared-title")).toHaveCount(0);
  const durations = await page.evaluate(() => (window as unknown as { durations: number[] }).durations);
  expect(durations).toContain(450);
  await page.goBack();
  await expect(overlay(page)).toHaveCount(0);
  await page.goForward();
  await expect(overlay(page).locator(".detail-title")).toHaveText("Code Sentinel");
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
});
