import type { Locator } from "@playwright/test";

/**
 * Waits until an element holds still: the same box for `frames` animation frames in a row, and no finite CSS animation
 * or transition running on it or inside it (endless loops such as film grain or a trace pulse are ignored).
 *
 * Why (CI flakes, 2026-12-24): Playwright's own stability check is two frames. When a pointer action finds its target
 * moving, it retries with forced scrolls (end, centre, start alignment), and the page's smooth scrolling plays those
 * scrolls after the action has aimed: the cursor or the scroll-picked state then lands on something else.
 */
export async function untilStill(locator: Locator, { frames = 8, timeout = 10_000 } = {}): Promise<void> {
  await locator.evaluate((element, { frames, timeout }) => new Promise<void>((done, fail) => {
    const started = performance.now();
    let last = "";
    let still = 0;
    const tick = (now: number) => {
      const box = element.getBoundingClientRect();
      const key = `${box.x} ${box.y} ${box.width} ${box.height}`;
      const moving = element.getAnimations({ subtree: true }).some((animation) =>
        animation.playState === "running" && Number(animation.effect?.getComputedTiming().iterations) !== Infinity);
      still = key === last && !moving ? still + 1 : 0;
      last = key;
      if (still >= frames) done();
      else if (now - started > timeout) fail(new Error(`still moving after ${timeout} ms`));
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { frames, timeout });
}
