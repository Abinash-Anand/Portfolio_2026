import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import type { Portfolio, PortfolioEvent } from "../app/domain/portfolioData.ts";
import { useMotion } from "../engine/motion.ts";
import { registerSceneFrame, requestSceneFrame, sceneFramesConnected } from "../engine/sceneFrames.ts";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { DecodeText } from "../primitives/DecodeText.tsx";
import { Frame } from "../primitives/Frame.tsx";
import { Media } from "./Media.tsx";
import { TechnicalVisual } from "./TechnicalVisual.tsx";
import { createCurveStrip, curvePosition, type CurveFrame, type CurveStrip } from "./curveStrip.ts";
import { loadImage, paintPoster, posterSource, readPosterTheme, tokenRgb, type Poster } from "./curvePosters.ts";
import type { ProjectScenesProps } from "./ProjectScenes.tsx";
import { pageTop } from "../engine/motion.ts";

// The curved work strip (owner choice, 2026-12-24; prototype "Work, curved"). Carousel: one dark pinned scene, 100 svh
// + 70 per further product; scroll moves the strip (soft pull toward whole cards), the WebGL renderer bends it with
// speed, corner brackets frame the centre card, its title decodes when it changes, and hovering or focusing the frame
// plays the card's preview. Every frame is drawn from the shared scene engine. Off the pin (reduced motion, short
// screens, motion token off) the step buttons and keys move it instead. Grid: every product at once, only as the
// fallback without WebGL; visitors get no view switch (owner, 2026-12-24, designTaskList.md DS3). With events bound,
// the strip holds the products and then the events, one scroll (owner, 2026-12-24 review: "when the projects are
// finished it should automatically show the events … only then go down"). The Products · Events switch above the
// centre card shows which part the centre card is in and jumps to the start of a part. An event card is painted like a
// product's (its photo, else its project's picture), its caption names its kind, place and month and shows its
// outcome, and it opens the event page. The grid fallback shows one part at a time behind the same switch.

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

type Source = "products" | "events";
/** One card of the carousel: a product or an event, with what its caption shows and what opening it emits. */
type CurveItem = { key: string; title: string; meta: string; outcome?: string; poster: Poster; trigger: "onItemOpen" | "onEventOpen"; payload: { item: unknown; index: number } };
/** The Products · Events switch, drawn by the view that knows which part is showing; null without events. */
type Switcher = (active: Source, choose: (next: Source) => void) => ReactNode;
type ViewProps = ProjectScenesProps & { items: CurveItem[]; split: number; switcher: Switcher };

const productItems = (projects: readonly PortfolioProjectView[]): CurveItem[] =>
  projects.map((project, index) => ({ key: project.metadata.slug, title: project.metadata.title, meta: metaOf(project), poster: project, trigger: "onItemOpen", payload: { item: project, index } }));
const eventItems = (events: readonly PortfolioEvent[], projects: readonly PortfolioProjectView[], labels: Portfolio["labels"]): CurveItem[] =>
  events.map((event, index) => {
    const project = event.project ? projects.find((entry) => entry.metadata.slug === event.project) : undefined;
    const [year, month] = event.start.split("-");
    const kind = labels.eventKinds[event.kind];
    return {
      key: `event:${event.slug}`, title: event.title, outcome: event.outcome?.text,
      meta: [kind, event.location, `${labels.months[Number(month) - 1]} ${year}`].filter(Boolean).join(" · "),
      poster: { metadata: { title: event.title, media: event.media ?? project?.metadata.media }, visual: project?.visual ?? { kind: "nodes", label: kind } },
      trigger: "onEventOpen", payload: { item: event, index },
    };
  });

export function ProjectCurve(props: ProjectScenesProps) {
  const [webgl, setWebgl] = useState(canDrawStrip);
  // The grid fallback shows one part at a time; the carousel shows both in one strip.
  const [source, setSource] = useState<Source>("products");
  const { projects, labels, sourceLabels } = props;
  const events = props.events ?? [];
  const withEvents = !!sourceLabels && events.length > 0;
  const products = useMemo(() => productItems(projects), [projects]);
  const happenings = useMemo(() => (withEvents ? eventItems(events, projects, labels) : []), [withEvents, events, projects, labels]);
  const all = useMemo(() => [...products, ...happenings], [products, happenings]);
  const switcher: Switcher = (active, choose) => (withEvents ? (
    <div className="project-curve-source" role="group" aria-label={sourceLabels!.group} data-source={active}>
      {(["products", "events"] as const).map((entry) => (
        <button key={entry} type="button" aria-pressed={active === entry} onClick={() => choose(entry)}>
          {sourceLabels![entry]} <span>{String(entry === "events" ? events.length : projects.length).padStart(2, "0")}</span>
        </button>
      ))}
    </div>
  ) : null);
  const fail = useCallback(() => setWebgl(false), []);
  // Set once the block has settled on carousel or grid (the strip drew, or the grid is showing); tests wait for it.
  const [drawn, setDrawn] = useState(false);
  const ready = useCallback(() => setDrawn(true), []);
  return (
    <div className="project-scenes project-curve-block" data-view={webgl ? "carousel" : "grid"} data-ready={!webgl || drawn ? "" : undefined}>
      {webgl
        ? <Carousel {...props} items={all} split={products.length} switcher={switcher} onFail={fail} onReady={ready} />
        : <Grid {...props} items={source === "events" && withEvents ? happenings : products} split={products.length} switcher={(_, choose) => switcher(source, (next) => { setSource(next); choose(next); })} />}
    </div>
  );
}

function Carousel({ items, split, switcher, labels, backdrop, stepLabels, sourceLabels, actions, onFail, onReady }: ViewProps & { onFail: () => void; onReady: () => void }) {
  const m = useMotion();
  const count = items.length;
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(0);
  const control = useRef<{ go: (index: number) => void; hover: (on: boolean) => void } | null>(null);
  // The renderer is rebuilt only when the cards themselves change (another list, new pictures), not on every render.
  const latest = useRef(items);
  latest.current = items;
  const signature = items.map((item) => `${item.key}:${posterSource(item.poster)}`).join("|");
  useEffect(() => setCurrent(0), [signature]);

  useEffect(() => {
    const element = track.current;
    const surface = canvas.current;
    const stage = element?.querySelector<HTMLElement>(":scope > .pinned-stage");
    if (!element || !surface || !stage) return;
    const cards = latest.current;
    const strip: CurveStrip | null = createCurveStrip(surface, tokenRgb(element, "--color-light"));
    if (!strip) { onFail(); return; }
    onReady();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const s = { position: 0, velocity: 0, hover: 0, hoverTarget: 0, manual: 0, time: 0, shown: 0, ready: false, pinned: false, progress: 0, card: null as CurveFrame["card"] | null, drawn: "" };
    let cardsKey = "";
    let cancelled = false;
    const clampIndex = (value: number) => Math.min(count - 1, Math.max(0, value));
    const target = () => (s.pinned ? curvePosition(s.progress, count) : s.manual);
    const frameOf = (): CurveFrame => ({ card: s.card!, position: s.position, velocity: s.velocity, hover: s.hover, time: s.time, loop: count >= 5, still: reduced.matches });
    // `drawn`: the position and hover of the last frame drawn at rest. A strip that is still and already drawn there (off
    // screen, or settled on screen) skips the GPU work until it moves again.
    const drawFrame = () => {
      strip.draw(frameOf());
      s.drawn = s.velocity === 0 ? `${s.position}:${s.hover}` : "";
    };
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
      drawFrame();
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
        const pictures = await Promise.all(cards.map(({ poster }) => (posterSource(poster) ? loadImage(posterSource(poster)) : Promise.resolve(null))));
        if (cancelled || key !== cardsKey) return;
        strip.setCards(cards.map(({ poster }, index) => ({
          still: paintPoster(poster, index, size.width, size.height, theme, pictures[index] ?? null, false),
          hover: paintPoster(poster, index, size.width, size.height, theme, pictures[index] ?? null, true),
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
      if (s.velocity === 0 && s.drawn === `${s.position}:${s.hover}`) return false;
      drawFrame();
      show();
      return s.position !== aim || s.velocity !== 0 || s.hover !== s.hoverTarget;
    };
    const unregister = registerSceneFrame(element, draw);
    control.current = {
      go(index) {
        const next = clampIndex(index);
        if (s.pinned && count > 1) {
          const top = pageTop(element) + (element.offsetHeight - innerHeight) * (next / (count - 1));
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

  const shown = items[current] ?? items[0];
  if (!shown) return null;
  // Which part the centre card is in; the switch follows it, and pressing a side jumps to that part's first card.
  const active: Source = current >= split ? "events" : "products";
  const steps = active === "events" && sourceLabels ? { previous: sourceLabels.previous, next: sourceLabels.next } : stepLabels;
  const open = (item: CurveItem, index: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (plainClick(event)) rememberSharedTitle(event.currentTarget.closest(".project-curve-stage")?.querySelector(`[data-index="${index}"] .project-scene-title`) ?? null);
    actions.link(item.trigger, item.payload)(event);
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
        {switcher(active, (next) => control.current?.go(next === "events" ? split : 0))}
        {/* One caption per product, stacked; the centre card's shows. Each title is a real link: focusing one brings
            its card to the centre, so the products read and tab as an ordinary list. Focus that comes back to the
            centre card's caption (closing its case study with Escape) leaves the page where it is. */}
        <ol className="project-curve-captions">
          {items.map((item, index) => (
            <li key={item.key} className="project-scene project-panel" data-index={index} data-kind={item.trigger === "onEventOpen" ? "event" : "product"} data-current={index === current ? "" : undefined}>
              <h3 className="project-scene-title"><a href={actions.href(item.trigger, item.payload)} onClick={open(item, index)} data-cursor={labels.projectCursor}
                onFocus={(event) => { if (index !== current && event.currentTarget.matches(":focus-visible")) control.current?.go(index); control.current?.hover(true); }} onBlur={hover(false)} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
                <DecodeText className="project-scene-title-text" text={item.title} play="active" active={index === current} />
              </a></h3>
              {item.meta && <p>{item.meta}</p>}
              {item.outcome && <span className="project-curve-outcome">{item.outcome}</span>}
            </li>
          ))}
        </ol>
        {/* The centre card itself opens its product; the caption below is the link keyboards and screen readers use. */}
        <a className="project-curve-frame" href={actions.href(shown.trigger, shown.payload)} onClick={open(shown, current)} data-cursor={labels.projectCursor}
          tabIndex={-1} aria-hidden="true" onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
          <i /><i /><i /><i />
        </a>
        <p className="visually-hidden" aria-live="polite">{`${shown.title}${shown.meta ? `, ${shown.meta}` : ""}`}</p>
        {steps && count > 1 && (
          <div className="project-curve-steps">
            <button type="button" aria-label={steps.previous} disabled={current === 0} onClick={() => step(-1)}><span aria-hidden="true">←</span></button>
            <button type="button" aria-label={steps.next} disabled={current === count - 1} onClick={() => step(1)}><span aria-hidden="true">→</span></button>
          </div>
        )}
      </div>
    </div>
  );
}

function Grid({ items, switcher, labels, actions }: ViewProps) {
  const active: Source = items[0]?.trigger === "onEventOpen" ? "events" : "products";
  const open = (item: CurveItem) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (plainClick(event)) rememberSharedTitle(event.currentTarget.closest(".project-scene")?.querySelector(".project-scene-title") ?? null);
    actions.link(item.trigger, item.payload)(event);
  };
  return (
    <div className="project-curve-gridview">
      {switcher(active, () => {})}
      <ul className="project-curve-grid">
        {items.map((item) => {
          const { media } = item.poster.metadata;
          return (
            // The title is the card's one link (keyboards, screen readers); the picture opens it too, for pointers.
            <li key={item.key} className="project-scene project-panel project-curve-card bracketed" data-kind={item.trigger === "onEventOpen" ? "event" : "product"}>
              <h3 className="project-scene-title"><a href={actions.href(item.trigger, item.payload)} onClick={open(item)} data-cursor={labels.projectCursor}><span className="project-scene-title-text">{item.title}</span></a></h3>
              <a className="project-curve-card-picture" href={actions.href(item.trigger, item.payload)} onClick={open(item)} data-cursor={labels.projectCursor} tabIndex={-1} aria-hidden="true">
                <Frame>{media ? <Media media={media} still decorative className="project-scene-media" /> : <span className="project-scene-drawing"><TechnicalVisual visual={item.poster.visual} large /></span>}</Frame>
              </a>
              {item.meta && <p className="project-curve-card-meta">{item.meta}</p>}
              {item.outcome && <span className="project-curve-outcome">{item.outcome}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
