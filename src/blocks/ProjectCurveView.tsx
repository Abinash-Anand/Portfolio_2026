import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { useMotion } from "../engine/motion.ts";
import { registerSceneFrame, requestSceneFrame, sceneFramesConnected } from "../engine/sceneFrames.ts";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { DecodeText } from "../primitives/DecodeText.tsx";
import { Frame } from "../primitives/Frame.tsx";
import { Media } from "./Media.tsx";
import { TechnicalVisual } from "./TechnicalVisual.tsx";
import { createCurveStrip, curvePosition, type CurveFrame, type CurveStrip } from "./curveStrip.ts";
import { loadImage, paintPoster, posterSource, readPosterTheme, tokenRgb } from "./curvePosters.ts";
import type { ProjectScenesProps } from "./ProjectScenes.tsx";

// The curved work strip (owner choice, 2026-12-24; prototype "Work, curved"). Carousel: one dark pinned scene, 100 svh
// + 70 per further product; scroll moves the strip (soft pull toward whole cards), the WebGL renderer bends it with
// speed, corner brackets frame the centre card, its title decodes when it changes, and hovering or focusing the frame
// plays the card's preview. Every frame is drawn from the shared scene engine. Off the pin (reduced motion, short
// screens, motion token off) the step buttons and keys move it instead. Grid: every product at once, only as the
// fallback without WebGL; visitors get no view switch (owner, 2026-12-24, designTaskList.md DS3). Products only.

type Payload = { item: PortfolioProjectView; index: number };
const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
// Whether this browser can draw the strip, probed once before the carousel first renders (no carousel flashing up
// and swapping for the grid). The server render assumes yes.
let webglProbe: boolean | undefined;
function canDrawStrip() {
  if (typeof document === "undefined" || typeof document.createElement !== "function") return true;
  if (webglProbe === undefined) {
    // The strip's own setup (context options, shaders), not just "is there a WebGL context".
    try {
      const strip = createCurveStrip(document.createElement("canvas"), [1, 1, 1]);
      webglProbe = !!strip;
      strip?.dispose({ loseContext: true });
    } catch {
      webglProbe = false;
    }
  }
  return webglProbe;
}
const metaOf = (project: PortfolioProjectView) => [project.metadata.category, project.metadata.year].filter(Boolean).join(" · ");

export function ProjectCurve(props: ProjectScenesProps) {
  const [webgl, setWebgl] = useState(canDrawStrip);
  const fail = useCallback(() => setWebgl(false), []);
  // Set once the block has settled on carousel or grid (the strip drew, or the grid is showing); tests wait for it.
  const [drawn, setDrawn] = useState(false);
  const ready = useCallback(() => setDrawn(true), []);
  return (
    <div className="project-scenes project-curve-block" data-view={webgl ? "carousel" : "grid"} data-ready={!webgl || drawn ? "" : undefined}>
      {webgl ? <Carousel {...props} onFail={fail} onReady={ready} /> : <Grid {...props} />}
    </div>
  );
}

function Carousel({ projects, labels, backdrop, stepLabels, actions, onFail, onReady }: ProjectScenesProps & { onFail: () => void; onReady: () => void }) {
  const m = useMotion();
  const count = projects.length;
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(0);
  const control = useRef<{ go: (index: number) => void; hover: (on: boolean) => void } | null>(null);
  // The renderer is rebuilt only when the products themselves change, not on every render.
  const latest = useRef(projects);
  latest.current = projects;
  const signature = projects.map((project) => `${project.metadata.slug}:${posterSource(project)}`).join("|");

  useEffect(() => {
    const element = track.current;
    const surface = canvas.current;
    const stage = element?.querySelector<HTMLElement>(":scope > .pinned-stage");
    if (!element || !surface || !stage) return;
    const projects = latest.current;
    const strip: CurveStrip | null = createCurveStrip(surface, tokenRgb(element, "--color-light"));
    if (!strip) { onFail(); return; }
    onReady();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const s = { position: 0, velocity: 0, hover: 0, hoverTarget: 0, manual: 0, time: 0, shown: 0, ready: false, pinned: false, progress: 0, card: null as CurveFrame["card"] | null };
    let cardsKey = "";
    let cancelled = false;
    const clampIndex = (value: number) => Math.min(count - 1, Math.max(0, value));
    const target = () => (s.pinned ? curvePosition(s.progress, count) : s.manual);
    const frameOf = (): CurveFrame => ({ card: s.card!, position: s.position, velocity: s.velocity, hover: s.hover, time: s.time, loop: count >= 5, still: reduced.matches });
    const show = () => {
      const index = clampIndex(Math.round(s.position));
      if (index !== s.shown) { s.shown = index; setCurrent(index); }
    };
    // A still frame, for when the engine is not driving this scene (not loaded yet, motion token off).
    const drawStill = () => {
      if (!s.ready || !s.card) return;
      s.position = target();
      s.velocity = 0;
      s.hover = s.hoverTarget;
      strip.draw(frameOf());
      show();
    };
    const wake = () => (sceneFramesConnected() && element.hasAttribute("data-scroll-scene") ? requestSceneFrame() : drawStill());
    const measure = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const small = width < 800;
      const cardWidth = Math.round(small ? width * 0.66 : Math.min(640, Math.max(320, width * 0.272)));
      const cardHeight = Math.round(cardWidth * 0.62);
      s.card = { width: cardWidth, height: cardHeight, gap: Math.round(cardWidth * 0.068), centreY: Math.round(height * (small ? 0.42 : 0.46)) };
      s.pinned = getComputedStyle(stage).position === "sticky";
      element.style.setProperty("--curve-card-w", `${cardWidth}px`);
      element.style.setProperty("--curve-card-h", `${cardHeight}px`);
      element.style.setProperty("--curve-centre-y", `${s.card.centreY}px`);
      const ratio = Math.min(devicePixelRatio || 1, 2);
      strip.resize(width, height, ratio);
      return { width: Math.round(cardWidth * ratio), height: Math.round(cardHeight * ratio) };
    };
    const paint = async () => {
      const size = measure();
      const key = `${size.width}x${size.height}`;
      if (key !== cardsKey) {
        cardsKey = key;
        const theme = readPosterTheme(element);
        await document.fonts.ready;
        const pictures = await Promise.all(projects.map((project) => (posterSource(project) ? loadImage(posterSource(project)) : Promise.resolve(null))));
        if (cancelled || key !== cardsKey) return;
        strip.setCards(projects.map((project, index) => ({
          still: paintPoster(project, index, size.width, size.height, theme, pictures[index] ?? null, false),
          hover: paintPoster(project, index, size.width, size.height, theme, pictures[index] ?? null, true),
        })));
        s.ready = true;
      }
      if (s.ready) { s.position = target(); drawStill(); wake(); }
    };
    const draw = (progress: number, elapsed: number) => {
      s.progress = progress;
      if (!s.ready || !s.card) return false;
      const aim = target();
      const dt = elapsed / 1000;
      const previous = s.position;
      if (reduced.matches) { s.position = aim; s.hover = s.hoverTarget; }
      else {
        s.position += (aim - s.position) * (1 - Math.exp(-dt * 9));
        if (Math.abs(aim - s.position) < 0.0005) s.position = aim;
        s.hover += (s.hoverTarget - s.hover) * (1 - Math.exp(-dt * 9));
        if (Math.abs(s.hoverTarget - s.hover) < 0.002) s.hover = s.hoverTarget;
      }
      const speed = dt > 0 ? (s.position - previous) / dt : 0;
      s.velocity += (speed - s.velocity) * (1 - Math.exp(-dt * 10));
      if (s.position === aim && Math.abs(s.velocity) < 0.002) s.velocity = 0;
      s.time += elapsed;
      strip.draw(frameOf());
      show();
      return s.position !== aim || s.velocity !== 0 || s.hover !== s.hoverTarget;
    };
    const unregister = registerSceneFrame(element, draw);
    control.current = {
      go(index) {
        const next = clampIndex(index);
        if (s.pinned && count > 1) {
          const top = element.getBoundingClientRect().top + scrollY + (element.offsetHeight - innerHeight) * (next / (count - 1));
          scrollTo({ top, behavior: reduced.matches ? "instant" : "smooth" });
        } else { s.manual = next; wake(); }
      },
      hover(on) { s.hoverTarget = on ? 1 : 0; wake(); },
    };
    const resize = new ResizeObserver(() => { void paint(); });
    resize.observe(stage);
    const motionChange = () => { void paint(); };
    reduced.addEventListener("change", motionChange);
    void paint();
    return () => {
      cancelled = true;
      unregister();
      resize.disconnect();
      reduced.removeEventListener("change", motionChange);
      control.current = null;
      strip.dispose();
    };
  }, [signature, count, onFail]);

  const project = projects[current] ?? projects[0];
  if (!project) return null;
  const open = (item: PortfolioProjectView, index: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (plainClick(event)) rememberSharedTitle(event.currentTarget.closest(".project-curve-stage")?.querySelector(`[data-index="${index}"] .project-scene-title`) ?? null);
    actions.link("onItemOpen", { item, index } satisfies Payload)(event);
  };
  const hover = (on: boolean) => () => control.current?.hover(on);
  const step = (delta: number) => control.current?.go(current + delta);
  return (
    <div ref={track} className="project-curve pinned-track" style={{ "--pin-length": `${100 + Math.max(1, count - 1) * 70}svh`, "--pin-length-phone": `${100 + Math.max(1, count - 1) * 60}svh` } as CSSProperties} {...m.scene("pinned")}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
        if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
      }}>
      <div className="project-curve-stage pinned-stage">
        {backdrop && <img className="project-curve-backdrop" src={backdrop} alt="" aria-hidden="true" loading="lazy" decoding="async" />}
        <canvas ref={canvas} className="project-curve-canvas" aria-hidden="true" />
        <span className="film-grain" aria-hidden="true" />
        {/* One caption per product, stacked; the centre card's shows. Each title is a real link: focusing one brings
            its card to the centre, so the products read and tab as an ordinary list. */}
        <ol className="project-curve-captions">
          {projects.map((item, index) => (
            <li key={item.metadata.slug} className="project-scene project-panel" data-index={index} data-current={index === current ? "" : undefined}>
              <h3 className="project-scene-title"><a href={actions.href("onItemOpen", { item, index } satisfies Payload)} onClick={open(item, index)} data-cursor={labels.projectCursor}
                onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) control.current?.go(index); control.current?.hover(true); }} onBlur={hover(false)} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
                <DecodeText text={item.metadata.title} play="active" active={index === current} />
              </a></h3>
              {metaOf(item) && <p>{metaOf(item)}</p>}
            </li>
          ))}
        </ol>
        {/* The centre card itself opens its product; the caption below is the link keyboards and screen readers use. */}
        <a className="project-curve-frame" href={actions.href("onItemOpen", { item: project, index: current } satisfies Payload)} onClick={open(project, current)} data-cursor={labels.projectCursor}
          tabIndex={-1} aria-hidden="true" onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
          <i /><i /><i /><i />
        </a>
        <p className="visually-hidden" aria-live="polite">{`${project.metadata.title}${metaOf(project) ? `, ${metaOf(project)}` : ""}`}</p>
        {stepLabels && count > 1 && (
          <div className="project-curve-steps">
            <button type="button" aria-label={stepLabels.previous} disabled={current === 0} onClick={() => step(-1)}><span aria-hidden="true">←</span></button>
            <button type="button" aria-label={stepLabels.next} disabled={current === count - 1} onClick={() => step(1)}><span aria-hidden="true">→</span></button>
          </div>
        )}
      </div>
    </div>
  );
}

function Grid({ projects, labels, actions }: ProjectScenesProps) {
  const open = (payload: Payload) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (plainClick(event)) rememberSharedTitle(event.currentTarget.closest(".project-scene")?.querySelector(".project-scene-title") ?? null);
    actions.link("onItemOpen", payload)(event);
  };
  return (
    <div className="project-curve-gridview">
      <ul className="project-curve-grid">
        {projects.map((project, index) => {
          const payload: Payload = { item: project, index };
          return (
            // The title is the product's one link (keyboards, screen readers); the picture opens it too, for pointers.
            <li key={project.metadata.slug} className="project-scene project-panel project-curve-card bracketed">
              <h3 className="project-scene-title"><a href={actions.href("onItemOpen", payload)} onClick={open(payload)} data-cursor={labels.projectCursor}>{project.metadata.title}</a></h3>
              <a className="project-curve-card-picture" href={actions.href("onItemOpen", payload)} onClick={open(payload)} data-cursor={labels.projectCursor} tabIndex={-1} aria-hidden="true">
                <Frame>{project.metadata.media ? <Media media={project.metadata.media} still decorative className="project-scene-media" /> : <span className="project-scene-drawing"><TechnicalVisual visual={project.visual} large /></span>}</Frame>
              </a>
              {metaOf(project) && <p className="project-curve-card-meta">{metaOf(project)}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
