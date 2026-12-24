import { useEffect } from "react";
import { parseKeyframes, sampleKeyframes, type Keyframes } from "./engine/keyframes.ts";
import { connectSceneFrames, sceneFrameOf } from "./engine/sceneFrames.ts";
import { withHoldsReleased } from "./engine/motion.ts";

type Frames = Keyframes;
type LayerState = { x: number; y: number; scale: number; opacity: number; rotate: number; blur: number };
type ScrollLayer = {
  element: HTMLElement;
  current: LayerState | null;
  frames: Record<keyof LayerState, Frames>;
  phase: number;
  strength: number;
  /** Strength on phones (data-phone), in place of the viewport attenuation; null keeps the attenuation. */
  phone: number | null;
  damping: number;
  pointer: number;
  pointerX: number;
  pointerY: number;
};
type ScrollScene = {
  element: HTMLElement;
  root: HTMLElement | null;
  layers: ScrollLayer[];
  /** Layout top of the scene inside its scroll root. */
  top: number;
  start: number;
  end: number;
  range: number;
  /** Pinned and held: layers follow scroll 1:1 at full strength on every screen size. */
  scrubbed: boolean;
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
const keys: (keyof LayerState)[] = ["x", "y", "scale", "opacity", "rotate", "blur"];
const defaults: LayerState = { x: 0, y: 0, scale: 1, opacity: 1, rotate: 0, blur: 0 };

const frames = parseKeyframes;

// Extreme wheel/trackpad input dampening: a single native wheel event can report a deltaY of 1000px+ during an
// aggressive flick, letting the browser jump several sections almost instantly. Below this threshold every wheel
// event is left completely untouched (slow/normal/fast scrolling is unmodified native behavior). Above it, only the
// excess is compressed through an asymptotic curve, so damping grows progressively stronger for more extreme input
// without ever hard-capping it -- a sustained aggressive gesture (many events) still reaches the bottom quickly.
export const wheelPassThrough = 160;
export const wheelSoftRange = 420;
export function dampenWheelDelta(raw: number): number {
  const magnitude = Math.abs(raw);
  if (magnitude <= wheelPassThrough) return raw;
  const excess = magnitude - wheelPassThrough;
  const compressed = wheelSoftRange * (1 - Math.exp(-excess / wheelSoftRange));
  return Math.sign(raw) * (wheelPassThrough + compressed);
}
// Wheel inertia (owner approved 2026-12-23, from the cinematic prototype; STABILITY_CONTRACT.md section 4): wheel input
// moves a target and the engine's own frame eases the page towards it with this time constant. Keyboard, touch,
// scrollbar and reduced motion stay native; any scroll the engine did not make cancels the glide.
export const inertiaTime = 110;
export function inertiaStep(current: number, target: number, elapsed: number): number {
  const next = current + (target - current) * (1 - Math.exp(-elapsed / inertiaTime));
  return Math.abs(target - next) < 0.5 ? target : next;
}
/** True when the wheel should scroll something inside the page first (a nested scroller that can still move). */
function nestedScroller(start: EventTarget | null, delta: number): boolean {
  for (let node = start instanceof Element ? start : null; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    if (node.scrollHeight <= node.clientHeight + 1) continue;
    const overflow = getComputedStyle(node).overflowY;
    if (overflow !== "auto" && overflow !== "scroll") continue;
    if (delta > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 0) return true;
  }
  return false;
}
function normalizedWheelDelta(event: WheelEvent): number {
  if (event.deltaMode === 1) return event.deltaY * 16; // DOM_DELTA_LINE
  if (event.deltaMode === 2) return event.deltaY * innerHeight; // DOM_DELTA_PAGE
  return event.deltaY;
}

function layoutTop(element: HTMLElement) {
  let top = 0;
  let ancestor: HTMLElement | null = element;
  while (ancestor) {
    top += ancestor.offsetTop;
    ancestor = ancestor.offsetParent as HTMLElement | null;
  }
  return top;
}

/** Starts the shared scene engine on the current document; returns the function that stops it. */
export function startScrollSceneEngine(): () => void {
  {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = matchMedia("(pointer: fine)");
    const layerCache = new WeakMap<HTMLElement, ScrollLayer>();
    const renderedVariables = new WeakMap<HTMLElement, Map<string, string>>();
    const revealed = new WeakSet<Element>();
    const rootHeights = new Map<HTMLElement | null, number>();
    // Furthest scroll position of each root (null: the page), for entrances near the end of a scroll area.
    const rootMax = new Map<HTMLElement | null, number>();
    const observedSizes = new Set<Element>();
    let scenes: ScrollScene[] = [];
    // Sheet rise (src/engine/sceneFrames.ts): each section that rises, the one it covers, and its own page top.
    let holds: { held: HTMLElement; next: HTMLElement; nextTop: number }[] = [];
    const heldElements = new Set<HTMLElement>();
    let viewportHeight = innerHeight;
    let viewportWidth = innerWidth;
    let pageMax = 0;
    let geometryDirty = true;
    let frame = 0;
    let lastTime = 0;
    // The wheel glide: where the page is easing to, and the scroll position the engine last wrote.
    let glide: { current: number; target: number } | null = null;
    let glideWritten = -1;
    let disposed = false;
    let pointerX = -100;
    let pointerY = -100;
    let pointerPresent = false;
    let pointerTarget: HTMLElement | null = null;
    let previousPointerTarget: HTMLElement | null = null;
    let cursorDirty = false;
    let cursor: HTMLElement | null = null;
    // Where the page-progress variable is written (the progress line). Writing it on <html> made every scroll frame
    // restyle the whole document (~1,250 elements, the main scroll hitch measured on 2026-12-23); written on the line
    // itself it restyles one element. The document root stays the fallback for a page with no progress line.
    let progressTargets: HTMLElement[] = [];
    let previewX = 0;
    let previewY = 0;
    let previewPlaced = false;

    const writeVariable = (element: HTMLElement, name: string, value: string) => {
      let values = renderedVariables.get(element);
      if (!values) {
        values = new Map();
        renderedVariables.set(element, values);
      }
      if (values.get(name) !== value) {
        element.style.setProperty(name, value);
        values.set(name, value);
      }
    };

    const requestRender = () => {
      if (!frame && !disposed) frame = requestAnimationFrame(render);
    };
    const invalidateGeometry = () => {
      geometryDirty = true;
      requestRender();
    };
    const reveals = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          reveals.unobserve(entry.target);
        }
      }),
      { threshold: 0.12 },
    );
    const resizeObserver = new ResizeObserver(invalidateGeometry);
    // Scenes well off screen are marked data-offscreen, so their endless decorative loops (the stack matrix's trace
    // pulse) pause instead of restyling the page every frame while nobody can see them (2026-12-23).
    const onScreen = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.target.toggleAttribute("data-offscreen", !entry.isIntersecting)),
      { rootMargin: "25% 0px" },
    );
    const watchedScenes = new WeakSet<Element>();

    function measure() {
      withHoldsReleased(measureReleased);
    }

    function measureReleased() {
      viewportHeight = innerHeight;
      viewportWidth = innerWidth;
      pageMax = Math.max(0, document.documentElement.scrollHeight - viewportHeight);
      rootHeights.clear();
      rootHeights.set(null, viewportHeight);
      rootMax.clear();
      rootMax.set(null, pageMax);
      const sizeTargets = new Set<Element>([document.documentElement]);
      scenes = [...document.querySelectorAll<HTMLElement>("[data-scroll-scene]")].map((element) => {
        const root = element.closest<HTMLElement>(".overlay-scroll");
        const height = root ? root.clientHeight : viewportHeight;
        if (root && !rootHeights.has(root)) {
          rootHeights.set(root, height);
          rootMax.set(root, Math.max(0, root.scrollHeight - height));
          sizeTargets.add(root);
        }
        const top = layoutTop(element) - (root ? layoutTop(root) : 0);
        const sectionHeight = element.offsetHeight;
        // A pinned scene (src/primitives/PinnedScene.tsx) runs 0 → 1 while its stage is held; when the stage is not
        // sticky (reduced motion, short screens, phones without the pin) it plays like a "visible" scene.
        const stage = element.dataset.sceneOrigin === "pinned" ? element.querySelector<HTMLElement>(":scope > .pinned-stage") : null;
        const pinned = Boolean(stage && getComputedStyle(stage).position === "sticky" && sectionHeight > height);
        const visibleOrigin = element.dataset.sceneOrigin === "visible" || (Boolean(stage) && !pinned);
        const range = pinned ? sectionHeight - height : visibleOrigin ? Math.max(sectionHeight - height, height * 0.2) * 2 : height + sectionHeight;
        const start = pinned ? top : visibleOrigin ? top - range / 2 : top - height;
        sizeTargets.add(element);
        if (!watchedScenes.has(element)) { watchedScenes.add(element); onScreen.observe(element); }
        const layers = [...element.querySelectorAll<HTMLElement>("[data-scroll-layer]")]
          .filter((layer) => layer.closest("[data-scroll-scene]") === element)
          .map((layer) => {
            const existing = layerCache.get(layer);
            if (existing) return existing;
            const configuration = Object.fromEntries(keys.map((key) => [key, frames(layer.dataset[key], defaults[key])])) as Record<keyof LayerState, Frames>;
            const state: ScrollLayer = {
              element: layer, current: null, frames: configuration,
              phase: Number(layer.dataset.phase || 0), strength: Number(layer.dataset.strength || 1),
              phone: layer.dataset.phone && Number.isFinite(Number(layer.dataset.phone)) ? clamp(Number(layer.dataset.phone)) : null,
              damping: clamp(Number(layer.dataset.damping || 0.18), 0.01, 1),
              pointer: Number(layer.dataset.pointer || 0), pointerX: 0, pointerY: 0,
            };
            layerCache.set(layer, state);
            return state;
          });
        return { element, root, layers, top, start, end: start + range, range, scrubbed: pinned };
      });
      const stillHeld = new Set<HTMLElement>();
      holds = [...document.querySelectorAll<HTMLElement>('[data-enter="rise"]')].flatMap((next) => {
        const held = next.previousElementSibling;
        if (!(held instanceof HTMLElement) || next.closest(".overlay-scroll")) return [];
        stillHeld.add(held);
        held.toggleAttribute("data-held", true);
        // A section shorter than the screen holds with its top at the top of the screen, not below it.
        writeVariable(held, "--hold-top", `${Math.min(0, Math.round(viewportHeight - held.offsetHeight))}px`);
        writeVariable(held, "--hold-view", `${viewportHeight}px`);
        sizeTargets.add(held);
        sizeTargets.add(next);
        return [{ held, next, nextTop: layoutTop(next) }];
      });
      heldElements.forEach((element) => {
        if (!stillHeld.has(element)) {
          element.removeAttribute("data-held");
          element.removeAttribute("data-hold-free");
          element.removeAttribute("data-hold-tip");
        }
      });
      heldElements.clear();
      stillHeld.forEach((element) => heldElements.add(element));
      observedSizes.forEach((element) => {
        if (!sizeTargets.has(element)) {
          resizeObserver.unobserve(element);
          observedSizes.delete(element);
        }
      });
      sizeTargets.forEach((element) => {
        if (!observedSizes.has(element)) {
          resizeObserver.observe(element);
          observedSizes.add(element);
        }
      });
      document.querySelectorAll(".reveal").forEach((element) => {
        if (!revealed.has(element)) {
          reveals.observe(element);
          revealed.add(element);
        }
      });
      cursor = document.querySelector(".cursor");
      progressTargets = [...document.querySelectorAll<HTMLElement>(".scroll-progress")];
      if (!progressTargets.length) progressTargets = [document.documentElement];
      geometryDirty = false;
    }

    function render(time: number) {
      if (geometryDirty) measure();
      const elapsed = lastTime ? Math.min(time - lastTime, 64) : 1000 / 60;
      lastTime = time;
      let unsettled = false;
      // Step the wheel glide first, so every scene below reads the position of this frame.
      if (glide) {
        if (reducedMotion.matches || document.body.classList.contains("overlay-open")) glide = null;
        else {
          glide.current = inertiaStep(glide.current, glide.target, elapsed);
          scrollTo({ top: glide.current, behavior: "instant" });
          glideWritten = window.scrollY;
          if (glide.current === glide.target) glide = null;
          else unsettled = true;
        }
      }
      const scrollPositions = new Map<HTMLElement | null, number>([[null, window.scrollY]]);
      rootHeights.forEach((_, root) => { if (root) scrollPositions.set(root, root.scrollTop); });
      const anchor = pointerTarget?.parentElement?.matches(".magnetic-anchor") ? pointerTarget.parentElement : pointerTarget;
      const pointerRect = anchor?.getBoundingClientRect();
      // Phones keep most of the travel (polishTaskList.md T3): at 26 % the scenes read as static on touch screens.
      const strength = viewportWidth < 600 ? 0.72 : viewportWidth < 1100 ? 0.85 : 1;
      const pointerEnabled = pointerPresent && finePointer.matches && !reducedMotion.matches;
      const writes: (() => void)[] = [];
      const progress = pageMax ? clamp((scrollPositions.get(null) ?? 0) / pageMax) : 0;
      writes.push(() => progressTargets.forEach((target) => writeVariable(target, "--progress", progress.toFixed(4))));
      // Sheet rise: how far the rising section covers the held one's screen (0 → 1), and the hold let go once it is
      // covered by half a screen more (the held section is out of sight on both sides of that line).
      const pageScroll = scrollPositions.get(null) ?? 0;
      holds.forEach(({ held, nextTop }) => {
        const top = nextTop - pageScroll;
        const cover = clamp((viewportHeight - top) / viewportHeight);
        const free = top < -viewportHeight * 0.5;
        // The folded sheet tips back only for the last stretch, so a resting section never carries a 3D transform.
        const tip = cover > 0.72 && !free;
        writes.push(() => {
          writeVariable(held, "--cover", cover.toFixed(3));
          if (held.hasAttribute("data-hold-free") !== free) held.toggleAttribute("data-hold-free", free);
          if (held.hasAttribute("data-hold-tip") !== tip) held.toggleAttribute("data-hold-tip", tip);
        });
      });

      scenes.forEach((scene) => {
        if (scene.root && !scene.root.closest(".overlay.open")) return;
        const sceneProgress = clamp(((scrollPositions.get(scene.root) ?? 0) - scene.start) / scene.range);
        // Entrance (T4): 0 while the scene's top is at the bottom of its screen, 1 once it reaches the top. Phones use it
        // for the entrances that desktop plays inside a pin.
        // A scene too close to the end to reach 1 is rescaled, so it comes to rest exactly at the end of the scroll.
        const rootHeight = rootHeights.get(scene.root) ?? viewportHeight;
        const entering = (scroll: number) => clamp((scroll - (scene.top - rootHeight)) / (rootHeight * 0.8));
        const reachable = entering(rootMax.get(scene.root) ?? Infinity);
        const enter = reachable > 0 && reachable < 1 ? clamp(entering(scrollPositions.get(scene.root) ?? 0) / reachable) : entering(scrollPositions.get(scene.root) ?? 0);
        writes.push(() => {
          writeVariable(scene.element, "--scene-progress", String(sceneProgress));
          writeVariable(scene.element, "--scene-enter", enter.toFixed(4));
        });
        // A block that paints its own pixels (src/engine/sceneFrames.ts) draws here, inside this one loop.
        const draw = sceneFrameOf(scene.element);
        if (draw) writes.push(() => { if (draw(sceneProgress, elapsed)) unsettled = true; });
        const sceneStrength = scene.scrubbed ? 1 : strength;
        scene.layers.forEach((layer) => {
          // Depth on phones (M1.6): a layer that opts in keeps that much of its travel instead of the attenuation.
          const strength = scene.scrubbed ? 1 : layer.phone === null || viewportWidth >= 1100 ? sceneStrength : Math.max(sceneStrength, layer.phone);
          const layerProgress = clamp(sceneProgress + layer.phase);
          const target = { ...defaults };
          keys.forEach((key) => {
            const values = layer.frames[key];
            const sampled = sampleKeyframes(values, layerProgress);
            target[key] = reducedMotion.matches ? defaults[key] : key === "opacity"
              ? clamp(1 + (sampled - 1) * strength)
              : key === "blur" ? Math.max(0, sampled * strength)
              : values.rest + (sampled - values.rest) * strength * layer.strength;
          });
          const amount = scene.scrubbed ? 1 : 1 - Math.pow(1 - layer.damping, elapsed / (1000 / 60));
          if (!layer.current || reducedMotion.matches) layer.current = { ...target };
          const current = layer.current;
          keys.forEach((key) => {
            const difference = target[key] - current[key];
            const tolerance = key === "scale" || key === "opacity" ? 0.00001 : 0.001;
            current[key] = Math.abs(difference) < tolerance ? target[key] : lerp(current[key], target[key], amount);
            if (Math.abs(difference) >= tolerance) unsettled = true;
          });
          const pointerStrength = pointerEnabled ? layer.pointer * strength : 0;
          const targetX = (pointerX / viewportWidth - 0.5) * pointerStrength;
          const targetY = (pointerY / viewportHeight - 0.5) * pointerStrength;
          layer.pointerX = lerp(layer.pointerX, targetX, amount);
          layer.pointerY = lerp(layer.pointerY, targetY, amount);
          if (Math.abs(layer.pointerX - targetX) > 0.001 || Math.abs(layer.pointerY - targetY) > 0.001) unsettled = true;
          writes.push(() => {
            keys.forEach((key) => {
              const unit = key === "x" || key === "y" || key === "blur" ? "px" : key === "rotate" ? "deg" : "";
              writeVariable(layer.element, `--scene-${key}`, `${current[key]}${unit}`);
            });
            writeVariable(layer.element, "--pointer-x", `${layer.pointerX}px`);
            // Unitless twins, for layers that turn with the pointer (e.g. rotateY(calc(var(--pointer-u-x) * 1deg))).
            writeVariable(layer.element, "--pointer-u-x", String(layer.pointerX));
            writeVariable(layer.element, "--pointer-u-y", String(layer.pointerY));
            writeVariable(layer.element, "--pointer-y", `${layer.pointerY}px`);
          });
        });
      });

      const activeTarget = pointerTarget;
      if (previousPointerTarget && previousPointerTarget !== activeTarget) {
        const previous = previousPointerTarget;
        writes.push(() => {
          ["--project-x", "--project-y", "--mag-x", "--mag-y"].forEach((name) => writeVariable(previous, name, "0px"));
        });
      }
      if (activeTarget && pointerRect) {
        const project = activeTarget.matches(".project-row");
        const offsetX = pointerEnabled ? pointerX - pointerRect.left - pointerRect.width / 2 : 0;
        const offsetY = pointerEnabled ? pointerY - pointerRect.top - pointerRect.height / 2 : 0;
        writes.push(() => {
          // Magnetic buttons lean toward the pointer by at most 8 px (B09).
          writeVariable(activeTarget, project ? "--project-x" : "--mag-x", `${project ? offsetX / Math.max(1, pointerRect.width) * 10 : clamp(offsetX * 0.12, -8, 8)}px`);
          writeVariable(activeTarget, project ? "--project-y" : "--mag-y", `${project ? offsetY / Math.max(1, pointerRect.height) * 8 : clamp(offsetY * 0.12, -8, 8)}px`);
        });
      }
      previousPointerTarget = activeTarget;
      // Preview card (B10, M1.8): right of the pointer, flipped left at the screen edge; vertically just below the row it
      // previews (above it when there is no room) so it never covers the row text; follows with a 120 ms lag.
      const preview = pointerPresent ? document.querySelector<HTMLElement>(".preview-card[data-anchor=\"pointer\"]") : null;
      if (preview) {
        const width = preview.offsetWidth, height = preview.offsetHeight;
        const right = pointerX + 24;
        const targetX = clamp(right + width > viewportWidth - 8 ? pointerX - 24 - width : right, 8, Math.max(8, viewportWidth - width - 8));
        const row = document.querySelector<HTMLElement>("[data-preview-source]")?.getBoundingClientRect();
        const below = row ? row.bottom + 12 : pointerY + 24;
        const above = row ? row.top - 12 - height : pointerY - 24 - height;
        const fitsBelow = below + height <= viewportHeight - 8;
        const targetY = !row ? clamp(fitsBelow ? below : above, 8, Math.max(8, viewportHeight - height - 8))
          : fitsBelow ? below : above >= 8 ? above
          // Neither side has room: take the roomier one and let the card run past the screen edge rather than cover the row.
          : viewportHeight - row.bottom >= row.top ? below : above;
        if (!previewPlaced || reducedMotion.matches) { previewX = targetX; previewY = targetY; previewPlaced = true; }
        else {
          const amount = 1 - Math.exp(-elapsed / 120);
          previewX = Math.abs(targetX - previewX) < 0.5 ? targetX : lerp(previewX, targetX, amount);
          previewY = Math.abs(targetY - previewY) < 0.5 ? targetY : lerp(previewY, targetY, amount);
          if (previewX !== targetX || previewY !== targetY) unsettled = true;
        }
        const x = previewX, y = previewY;
        writes.push(() => { writeVariable(preview, "--preview-x", `${x}px`); writeVariable(preview, "--preview-y", `${y}px`); });
      } else previewPlaced = false;
      if (cursorDirty && cursor) {
        const node = cursor;
        writes.push(() => {
          writeVariable(node, "--cursor-x", `${pointerX}px`);
          writeVariable(node, "--cursor-y", `${pointerY}px`);
        });
        cursorDirty = false;
      }
      writes.forEach((write) => write());
      frame = 0;
      if (unsettled) requestRender();
      else lastTime = 0;
    }

    const onPointer = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerPresent = true;
      pointerTarget = (event.target as Element).closest<HTMLElement>(".project-row, .magnetic-anchor .magnetic, .contact-action.magnetic");
      cursorDirty = true;
      requestRender();
    };
    const onPointerLeave = () => {
      pointerPresent = false;
      pointerTarget = null;
      requestRender();
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // pinch-zoom gesture, never intercept
      if ((event.target as Element | null)?.closest?.(".overlay-scroll")) return; // the overlay's own nested scroll container handles itself
      if (document.body.classList.contains("overlay-open")) return; // an open overlay: never scroll the page behind it
      const raw = normalizedWheelDelta(event);
      // Inertia: vertical wheel input that would scroll the page moves the glide's target instead (extreme deltas are
      // still dampened). Sideways gestures, Shift+wheel, nested scrollers and reduced motion stay native.
      const sideways = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!reducedMotion.matches && !sideways && raw !== 0 && !nestedScroller(event.target, raw)) {
        event.preventDefault();
        if (!glide) glide = { current: window.scrollY, target: window.scrollY };
        const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
        glide.target = clamp(glide.target + dampenWheelDelta(raw), 0, max);
        requestRender();
        return;
      }
      if (Math.abs(raw) <= wheelPassThrough) return; // slow/normal/fast scrolling: untouched, native handles it
      event.preventDefault();
      // "auto" defers to the page's own scroll-behavior CSS property (smooth here), which would silently reintroduce
      // an animated, laggy jump -- "instant" is the one that actually applies the delta immediately, matching how
      // the native wheel scroll this replaces would have felt.
      scrollBy({ top: dampenWheelDelta(raw), behavior: "instant" });
    };
    // A scroll the engine did not make (keys, scrollbar, touch, a link, the router) ends the glide where it is.
    const onPageScroll = () => { if (glide && Math.abs(window.scrollY - glideWritten) > 3) glide = null; };
    const endGlide = () => { glide = null; };
    const mutations = new MutationObserver((records) => {
      const selector = "[data-scroll-scene], [data-scroll-layer], .reveal, .overlay-scroll, .scroll-progress";
      if (records.some((record) => [...record.addedNodes, ...record.removedNodes].some((node) =>
        node instanceof Element && (node.matches(selector) || node.querySelector(selector)),
      ))) invalidateGeometry();
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("scroll", requestRender, { passive: true, capture: true });
    addEventListener("wheel", onWheel, { passive: false });
    addEventListener("scroll", onPageScroll, { passive: true });
    addEventListener("keydown", endGlide, true);
    addEventListener("pointerdown", endGlide, true);
    addEventListener("touchstart", endGlide, { capture: true, passive: true });
    addEventListener("resize", invalidateGeometry);
    addEventListener("orientationchange", invalidateGeometry);
    addEventListener("pointermove", onPointer, { passive: true });
    addEventListener("pointerover", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    reducedMotion.addEventListener("change", invalidateGeometry);
    finePointer.addEventListener("change", invalidateGeometry);
    document.fonts.addEventListener("loadingdone", invalidateGeometry);
    document.fonts.ready.then(() => { if (!disposed) invalidateGeometry(); });
    connectSceneFrames(requestRender);
    requestRender();

    return () => {
      disposed = true;
      connectSceneFrames(null);
      resizeObserver.disconnect();
      onScreen.disconnect();
      reveals.disconnect();
      mutations.disconnect();
      document.removeEventListener("scroll", requestRender, true);
      removeEventListener("wheel", onWheel);
      removeEventListener("scroll", onPageScroll);
      removeEventListener("keydown", endGlide, true);
      removeEventListener("pointerdown", endGlide, true);
      removeEventListener("touchstart", endGlide, true);
      removeEventListener("resize", invalidateGeometry);
      removeEventListener("orientationchange", invalidateGeometry);
      removeEventListener("pointermove", onPointer);
      removeEventListener("pointerover", onPointer);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      reducedMotion.removeEventListener("change", invalidateGeometry);
      finePointer.removeEventListener("change", invalidateGeometry);
      document.fonts.removeEventListener("loadingdone", invalidateGeometry);
      if (frame) cancelAnimationFrame(frame);
    };
  }
}

/** The engine as a hook, for code that bundles it eagerly. The site loads it on demand (src/engine/sceneEngine.ts). */
export function useScrollSceneEngine() {
  useEffect(() => startScrollSceneEngine(), []);
}

export const useParallaxEngine = useScrollSceneEngine;
