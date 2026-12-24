import { useEffect, useRef, type RefObject } from "react";
import { registerSceneFrame, requestSceneFrame, sceneFramesConnected } from "../engine/sceneFrames.ts";
import { createFoldDrum, foldLayout, foldPosition, type FoldDrum, type FoldLayout } from "./foldDrum.ts";
import { pageTop } from "../engine/motion.ts";

// Drives a folding vertical carousel (src/blocks/foldDrum.ts) from the shared scene engine: scroll progress through
// the pinned track becomes a position on the drum (soft pull toward whole cards), eased (e^-7t) with its speed kept for
// the liquid effects, exactly as the approved mockups. The view gets the card in focus through `onCurrent`; the track
// element carries `--fold-rest` (1 at rest on a card, 0 halfway between: the frame fades with it), `--fold-at` (0–1
// along the drum: the progress rail) and `data-fold-moving` (links over the card switch off while it moves).
// At rest the card in focus is also drawn into `rest`, a plain 2D canvas at whole device pixels over the drum, so its
// text is as crisp as the page's own (a WebGL texture is resampled, which softens small text at 125 % or 150 % scaling);
// the track carries `data-fold-still` while it shows (owner, 2026-12-24).

/** The crease glow of the mockups, warm white. */
const CREASE: readonly [number, number, number] = [1, 0.93, 0.82];

export type FoldPaint = (layout: FoldLayout, ratio: number) => Promise<readonly TexImageSource[] | null>;
export type FoldControl = { go(index: number): void; readonly layout: FoldLayout | null };

export function useFoldScene(options: {
  track: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  /** The crisp copy of the card in focus, shown at rest. */
  rest?: RefObject<HTMLCanvasElement | null>;
  count: number;
  /** Changes whenever the cards must be painted again (content, theme). */
  signature: string;
  shape: { tall: number; tallPhone: number; aspect: number };
  drum: { shade: number; crease: number };
  paint: FoldPaint;
  onCurrent: (index: number) => void;
  onLayout?: (layout: FoldLayout) => void;
  onFail: () => void;
}): RefObject<FoldControl | null> {
  const control = useRef<FoldControl | null>(null);
  const latest = useRef(options);
  latest.current = options;
  const { count, signature } = options;
  useEffect(() => {
    const element = latest.current.track.current;
    const surface = latest.current.canvas.current;
    const stage = element?.querySelector<HTMLElement>(":scope > .pinned-stage");
    if (!element || !surface || !stage) return;
    const drum: FoldDrum | null = createFoldDrum(surface, { ...latest.current.drum, glow: CREASE });
    if (!drum) { latest.current.onFail(); return; }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const s = { position: 0, velocity: 0, time: 0, progress: 0, shown: -1, ready: false, layout: null as FoldLayout | null, rest: -1, moving: false, drawnAt: Number.NaN };
    let paintKey = "";
    let cancelled = false;
    let painted: readonly TexImageSource[] = [];
    let restShown = -1;
    const restCanvas = latest.current.rest?.current ?? null;
    /** Places the crisp copy over the card in focus at whole pixels and draws that card into it. */
    const showRest = (index: number) => {
      if (!restCanvas || !s.layout) return;
      const card = painted[index] as HTMLCanvasElement | undefined;
      if (!card) return;
      const { width, height, offsetY } = s.layout;
      restCanvas.style.width = `${width}px`;
      restCanvas.style.height = `${height}px`;
      restCanvas.style.left = `${Math.round((stage.clientWidth - width) / 2)}px`;
      restCanvas.style.top = `${Math.round(stage.clientHeight / 2 + offsetY - height / 2)}px`;
      if (restShown !== index || restCanvas.width !== card.width || restCanvas.height !== card.height) {
        restCanvas.width = card.width;
        restCanvas.height = card.height;
        const g = restCanvas.getContext("2d");
        g?.clearRect(0, 0, card.width, card.height);
        g?.drawImage(card, 0, 0);
        restShown = index;
      }
    };
    const clampIndex = (value: number) => Math.min(count - 1, Math.max(0, value));
    const trackProgress = () => {
      const span = element.offsetHeight - innerHeight;
      return span > 0 ? Math.min(1, Math.max(0, -element.getBoundingClientRect().top / span)) : 0;
    };
    const publish = () => {
      const near = Math.round(s.position);
      const index = clampIndex(near);
      if (index !== s.shown) { s.shown = index; latest.current.onCurrent(index); }
      const rest = Math.min(1, Math.max(0, 1 - Math.abs(s.position - near) * 5));
      if (Math.abs(rest - s.rest) > 0.001) { s.rest = rest; element.style.setProperty("--fold-rest", rest.toFixed(3)); }
      element.style.setProperty("--fold-at", (count > 1 ? s.position / (count - 1) : 0).toFixed(4));
      const moving = rest < 0.6;
      if (moving !== s.moving) { s.moving = moving; element.toggleAttribute("data-fold-moving", moving); }
      const still = s.velocity === 0 && Math.abs(s.position - near) < 0.002 && near === index;
      if (still) showRest(index);
      element.toggleAttribute("data-fold-still", still && restShown === index);
    };
    // `drawnAt`: the position of the last frame drawn at rest. A scene that is still and already drawn there (off screen,
    // or settled on screen) skips the GPU work until it moves again.
    const render = () => {
      drum.draw({ layout: s.layout!, position: s.position, velocity: reduced.matches ? 0 : Math.max(-1, Math.min(1, s.velocity / 3)), time: s.time });
      s.drawnAt = s.velocity === 0 ? s.position : Number.NaN;
    };
    // A still frame, for when the engine is not driving this scene (not started yet, motion token off).
    const drawStill = () => {
      if (!s.ready || !s.layout) return;
      s.position = foldPosition(sceneFramesConnected() ? s.progress : trackProgress(), count);
      s.velocity = 0;
      render();
      publish();
    };
    const engineDriven = () => sceneFramesConnected() && element.hasAttribute("data-scroll-scene");
    const wake = () => (engineDriven() ? requestSceneFrame() : drawStill());
    const paint = async () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      const layout = foldLayout(width, height, latest.current.shape);
      const ratio = Math.min(devicePixelRatio || 1, 2);
      s.layout = layout;
      drum.resize(width, height, ratio);
      latest.current.onLayout?.(layout);
      const key = `${layout.width}x${layout.height}@${ratio}`;
      if (key !== paintKey) {
        paintKey = key;
        const cards = await latest.current.paint(layout, ratio);
        if (cancelled || key !== paintKey || !cards) return;
        drum.setCards(cards);
        painted = cards;
        restShown = -1;
        s.ready = true;
      }
      drawStill();
      wake();
    };
    const draw = (progress: number, elapsed: number) => {
      s.progress = progress;
      if (!s.ready || !s.layout) return false;
      const aim = foldPosition(progress, count);
      const dt = Math.max(elapsed / 1000, 0.001);
      const previous = s.position;
      if (reduced.matches) s.position = aim;
      else {
        s.position += (aim - s.position) * (1 - Math.exp(-dt * 7));
        if (Math.abs(aim - s.position) < 0.0003) s.position = aim;
      }
      s.velocity += ((s.position - previous) / dt - s.velocity) * (1 - Math.exp(-dt * 10));
      if (s.position === aim && Math.abs(s.velocity) < 0.002) s.velocity = 0;
      s.time += elapsed;
      if (s.velocity === 0 && s.position === s.drawnAt) return false;
      render();
      publish();
      return s.position !== aim || s.velocity !== 0;
    };
    const unregister = registerSceneFrame(element, draw);
    const scrolled = () => { if (!engineDriven()) drawStill(); };
    addEventListener("scroll", scrolled, { passive: true });
    control.current = {
      go(index) {
        const next = clampIndex(index);
        if (count < 2) return;
        const top = pageTop(element) + (element.offsetHeight - innerHeight) * (next / (count - 1)) + 1;
        scrollTo({ top, behavior: reduced.matches ? "instant" : "smooth" });
      },
      get layout() { return s.layout; },
    };
    const resize = new ResizeObserver(() => { void paint(); });
    resize.observe(stage);
    void document.fonts.ready.then(() => { if (!cancelled) { paintKey = ""; void paint(); } });
    return () => {
      cancelled = true;
      unregister();
      removeEventListener("scroll", scrolled);
      resize.disconnect();
      control.current = null;
      drum.dispose();
    };
  }, [signature, count]);
  return control;
}
