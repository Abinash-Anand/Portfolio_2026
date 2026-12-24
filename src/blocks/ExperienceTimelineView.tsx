import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Experience as ExperienceEntry, Portfolio } from "../app/domain/portfolioData.ts";
import { useMotion } from "../engine/motion.ts";
import { Odometer } from "../primitives/CountUp.tsx";
import type { ExperienceTimelineProps } from "./ExperienceTimeline.tsx";
import { statOf } from "./statChips.ts";
import { canDrawFold } from "./foldDrum.ts";
import { paintRoleCard, readFoldTheme } from "./foldCards.ts";
import { useFoldScene } from "./foldScene.ts";
import { loadImage } from "./curvePosters.ts";
import { scrollIntoViewUnheld } from "../engine/motion.ts";

// Experience (B04, makeoverTaskList.md M2.3): a pinned scene, 60 svh per role. The year rolls like an odometer when the
// role changes; the progress list fills role by role; the role card slides in from the right, its metric chips a little
// further (1.15×) for depth, with the next role waiting behind it. Equal-height step markers inside the track are
// watched by an IntersectionObserver to pick the role in view. "Read the full story" reports `onOpenStory`.
// Phones: no pin; every role is a card with its year at the top (the desktop card set is not rendered there).

const yearOf = (period: string) => /\d{4}/.exec(period)?.[0] ?? period;

function Highlights({ entry }: { entry: ExperienceEntry }) {
  if (!entry.highlights?.length) return null;
  const stats = entry.highlights.map(statOf);
  return stats.every(Boolean)
    ? <ul className="experience-stats">{stats.map((item) => <li key={`${item!.value}${item!.label}`}><b>{item!.value}</b><span>{item!.label}</span></li>)}</ul>
    : <ul className="experience-panel-highlights">{entry.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>;
}

function RoleCard({ entry, onOpenStory, labels, entered }: { entry: ExperienceEntry; onOpenStory: () => void; labels: Portfolio["labels"]; entered: boolean }) {
  return (
    <div className={`experience-panel${entered ? " is-entered" : ""}`}>
      <div className="experience-panel-top"><span className="experience-panel-period">{entry.period}</span><span className="experience-panel-tech">{entry.tech}</span></div>
      <h3 className="experience-panel-company">{entry.company}</h3>
      <p className="experience-panel-role">{entry.role}</p>
      <p className="experience-panel-description">{entry.description}</p>
      <div className="experience-panel-chips"><Highlights entry={entry} /></div>
      <button type="button" className="experience-panel-expand" onClick={onOpenStory} data-cursor={labels.experienceCursor}>{labels.experienceExpand}<b>↗</b></button>
    </div>
  );
}

function PhoneCards({ entries, labels, open }: { entries: readonly ExperienceEntry[]; labels: Portfolio["labels"]; open: (entry: ExperienceEntry, index: number) => () => void }) {
  const m = useMotion();
  return (
    <ol className="experience-cards">
      {entries.map((entry, index) => (
        <li key={entry.id} className="experience-card" {...m.scene()}>
          <div className="experience-card-year"><span>{yearOf(entry.period)}</span><span>{entry.period}</span></div>
          <RoleCard entry={entry} onOpenStory={open(entry, index)} labels={labels} entered />
        </li>
      ))}
    </ol>
  );
}

// Depth planes (cinematic pass, 2026-12-23; the owner's approved prototype): a pinned scene, 140 svh + 60 per role, in
// time order. Three planes travel up at three speeds (CSS, from --scene-progress): the years in outline far back
// (slowest), the company names in the middle, the role cards up front (fastest). Phones: the same cards as the timeline.
function Planes({ entries, labels, actions }: ExperienceTimelineProps) {
  const m = useMotion();
  const open = (entry: ExperienceEntry, index: number) => () => actions.emit("onOpenStory", { item: entry, index });
  const ordered = entries.map((entry, index) => ({ entry, index })).reverse();
  return (
    <>
      <div className="experience-planes pinned-track" data-pin-phone="off" style={{ "--pin-length": `${140 + entries.length * 60}svh`, "--roles": entries.length } as CSSProperties} {...m.scene("pinned")}>
        <div className="experience-planes-stage pinned-stage">
          <div className="experience-plane experience-plane-far" aria-hidden="true">{ordered.map(({ entry }, order) => <span key={entry.id} style={{ "--i": order } as CSSProperties}>{yearOf(entry.period)}</span>)}</div>
          <div className="experience-plane experience-plane-mid" aria-hidden="true">{ordered.map(({ entry }, order) => <span key={entry.id} style={{ "--i": order } as CSSProperties}>{entry.company}</span>)}</div>
          <ol className="experience-plane experience-plane-near">
            {ordered.map(({ entry, index }, order) => (
              <li key={entry.id} className="experience-plane-card" style={{ "--i": order } as CSSProperties}>
                <p className="experience-plane-period">{entry.period}</p>
                <h3>{entry.role}</h3>
                <b>{entry.company}</b>
                <button type="button" className="experience-panel-expand" onClick={open(entry, index)} data-cursor={labels.experienceCursor}>{labels.experienceExpand}<b>↗</b></button>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <PhoneCards entries={entries} labels={labels} open={open} />
    </>
  );
}

// Compact list (owner choice, 2026-12-24): one row per role, newest first: the period, the role and company, a few
// technologies and the story button. Corner crosses frame a row on hover and keyboard focus. No pin, the same on phones.
function List({ entries, labels, actions }: ExperienceTimelineProps) {
  const open = (entry: ExperienceEntry, index: number) => () => actions.emit("onOpenStory", { item: entry, index });
  return (
    <ol className="experience-list">
      {entries.map((entry, index) => (
        <li key={entry.id} className="experience-list-row bracketed">
          <p className="experience-list-period">{entry.period}</p>
          <div className="experience-list-role">
            <h3>{entry.role}</h3>
            <b>{entry.company}</b>
          </div>
          {entry.technologies.length > 0 && <ul className="experience-list-tech" aria-label={labels.experienceTechnologies}>{entry.technologies.slice(0, 4).map((item) => <li key={item}>{item}</li>)}</ul>}
          <button type="button" className="experience-panel-expand" onClick={open(entry, index)} data-cursor={labels.experienceCursor}>{labels.experienceExpand}<b>↗</b></button>
        </li>
      ))}
    </ol>
  );
}

// Folding vertical carousel (owner choice, 2026-12-24; designTaskList.md DS1, mockup docs/design/mockups/experience-fold):
// the curved work scene continues downwards. One dark pinned stage on the same blurred photo and grain, 100 svh + 85
// per further role, newest role first. Each role is a full-width card on a WebGL drum (src/blocks/foldDrum.ts): the
// card in focus lies flat inside the corner crosses, the next one peeks out curved under it, and scrolling folds the
// current role back over the top while the next unfolds. Frames come from the shared scene engine. "Read full story"
// on the card in focus (and every role in the hidden list) opens the story overlay. Reduced motion, short screens and
// browsers without usable WebGL get the compact list (CSS or the probe picks it).
const pad2 = (value: number) => String(value).padStart(2, "0");

function Fold(props: ExperienceTimelineProps) {
  const [webgl, setWebgl] = useState(canDrawFold);
  const fail = useCallback(() => setWebgl(false), []);
  if (!webgl || !props.entries.length) return <List {...props} />;
  return <FoldStage {...props} onFail={fail} />;
}

function FoldStage(props: ExperienceTimelineProps & { onFail: () => void }) {
  const { entries, labels, actions, backdrop, tones, stepLabels, onFail } = props;
  const m = useMotion();
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(0);
  const count = entries.length;
  const toneList = tones ?? ["photo", "paper", "dark"];
  const signature = `${entries.map((entry) => [entry.id, entry.company, entry.role, entry.period, entry.tech, ...(entry.highlights ?? [])].join("|")).join("||")}#${toneList.join()}#${backdrop ?? ""}`;
  const restCanvas = useRef<HTMLCanvasElement | null>(null);
  const control = useFoldScene({
    rest: restCanvas,
    track, canvas, count, signature,
    shape: { tall: 0.58, tallPhone: 0.56, aspect: 0.52 },
    drum: { shade: 0.28, crease: 0.22 },
    paint: async (layout, ratio) => {
      const element = track.current;
      if (!element) return null;
      const theme = readFoldTheme(element);
      const photo = backdrop && toneList.includes("photo") ? await loadImage(backdrop) : null;
      return entries.map((entry, index) => paintRoleCard({
        number: pad2(index + 1), period: entry.period, tech: entry.tech, company: entry.company, role: entry.role,
        year: yearOf(entry.period), highlights: entry.highlights ?? [], tone: toneList[index % toneList.length]!,
      }, layout.width * ratio, layout.height * ratio, theme, photo, ratio));
    },
    onCurrent: setCurrent,
    onLayout: (layout) => {
      const element = track.current;
      if (!element) return;
      element.style.setProperty("--fold-card-w", `${layout.width}px`);
      element.style.setProperty("--fold-card-h", `${layout.height}px`);
      element.style.setProperty("--fold-card-y", `${layout.offsetY}px`);
    },
    onFail,
  });
  const open = (entry: ExperienceEntry, index: number) => () => actions.emit("onOpenStory", { item: entry, index });
  const go = (index: number) => control.current?.go(index);
  const entry = entries[current] ?? entries[0]!;
  return (
    <>
      <div ref={track} className="experience-fold fold-track pinned-track" style={{ "--pin-length": `${100 + Math.max(1, count - 1) * 85}svh`, "--pin-length-phone": `${100 + Math.max(1, count - 1) * 85}svh` } as CSSProperties} {...m.scene("pinned")}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") { event.preventDefault(); go(current + 1); }
          if (event.key === "ArrowUp") { event.preventDefault(); go(current - 1); }
        }}>
        <div className="experience-fold-stage fold-stage pinned-stage" tabIndex={-1}>
          {backdrop && <img className="project-curve-backdrop" src={backdrop} alt="" aria-hidden="true" loading="lazy" decoding="async" />}
          <canvas ref={canvas} className="fold-canvas" aria-hidden="true" />
          <canvas ref={restCanvas} className="fold-rest-card" aria-hidden="true" />
          <span className="film-grain" aria-hidden="true" />
          <button type="button" className="fold-frame experience-fold-frame" onClick={open(entry, current)} data-cursor={labels.experienceCursor} aria-label={`${labels.experienceExpand}: ${entry.company}, ${entry.role}`}>
            <i /><i /><i /><i />
            <span className="fold-read" aria-hidden="true">{labels.experienceExpand} ↗</span>
          </button>
          <div className="fold-rail" aria-hidden="true"><span className="fold-now">{pad2(current + 1)}</span><span className="fold-rule"><span /></span><span>{pad2(count)}</span></div>
          {stepLabels && count > 1 && (
            <div className="fold-nav">
              <button type="button" aria-label={stepLabels.previous} onClick={() => go(current - 1)}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 10l5-5 5 5" /></svg></button>
              <button type="button" aria-label={stepLabels.next} onClick={() => go(current + 1)}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 6l5 5 5-5" /></svg></button>
            </div>
          )}
          <ol className="visually-hidden">
            {entries.map((item, index) => <li key={item.id}><button type="button" onFocus={() => go(index)} onClick={open(item, index)}>{`${item.company}, ${item.role}, ${item.period}. ${labels.experienceExpand}`}</button></li>)}
          </ol>
          <p className="visually-hidden" aria-live="polite">{`${entry.company}, ${entry.role}, ${entry.period}`}</p>
        </div>
      </div>
      <List {...props} />
    </>
  );
}

export default function ExperienceTimeline(props: ExperienceTimelineProps) {
  if (props.variant === "fold") return <Fold {...props} />;
  if (props.variant === "list") return <List {...props} />;
  if (props.variant === "planes") return <Planes {...props} />;
  return <Timeline {...props} />;
}

function Timeline({ entries, labels, actions }: ExperienceTimelineProps) {
  const m = useMotion();
  const total = entries.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [entered, setEntered] = useState(true);
  const trackRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const steps = [...track.querySelectorAll<HTMLElement>("[data-experience-step]")];
    const observer = new IntersectionObserver(
      (observed) => observed.forEach((entry) => {
        if (entry.isIntersecting) setActiveIndex(Number((entry.target as HTMLElement).dataset.experienceStep));
      }),
      { rootMargin: "-50% 0px -50%", threshold: 0 },
    );
    steps.forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, [total]);
  // Each new role slides in: drop the entered state for one frame, then restore it.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setEntered(false);
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)));
    return () => cancelAnimationFrame(frame);
  }, [activeIndex]);
  const active = entries[activeIndex]!;
  const next = entries[activeIndex + 1];
  const open = (entry: ExperienceEntry, index: number) => () => actions.emit("onOpenStory", { item: entry, index });
  const jumpTo = (index: number) => {
    const step = trackRef.current?.querySelector<HTMLElement>(`[data-experience-step="${index}"]`);
    if (step && step.offsetParent !== null) {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollIntoViewUnheld(step, { block: "center", behavior: reduced ? "auto" : "smooth" });
    } else {
      setActiveIndex(index);
    }
  };
  if (!active) return null;
  return (
    <>
      <div className="experience-track pinned-track" ref={trackRef} style={{ "--pin-length": `${100 + total * 60}svh` } as CSSProperties} {...m.scene("pinned")}>
        <div className="experience-steps" aria-hidden="true">
          {entries.map((item, index) => <div key={item.id} data-experience-step={index} style={{ height: `${100 / total}%` }} />)}
        </div>
        <div className="experience-sticky pinned-stage">
          <span className="experience-ghost scroll-layer" {...m.layer({ y: "0:70, 1:-70", scale: "0:1.2, 1:.9" })} aria-hidden="true">{yearOf(active.period)}</span>
          <div className="experience-grid">
            <div className="experience-selector" role="group" aria-label={labels.experienceTimelineAria}>
              <Odometer value={yearOf(active.period)} scrub={false} className="experience-year-roll" />
              <ol className="experience-roles">
                {entries.map((item, index) => (
                  <li key={item.id} data-state={index < activeIndex ? "done" : index === activeIndex ? "active" : undefined}>
                    <button type="button" className="experience-year" aria-current={index === activeIndex} onClick={() => jumpTo(index)}>
                      <i aria-hidden="true" /><span className="experience-role-company">{item.company}</span><span className="experience-role-year">{yearOf(item.period)}</span>
                    </button>
                  </li>
                ))}
              </ol>
              <span className="experience-selector-state">{String(activeIndex + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
            </div>
            <div className="experience-stage">
              <RoleCard entry={active} onOpenStory={open(active, activeIndex)} labels={labels} entered={entered} />
              {next && <div className="experience-next" aria-hidden="true"><span>{next.period}</span><b>{next.company}</b></div>}
            </div>
          </div>
        </div>
      </div>
      <ol className="experience-cards">
        {entries.map((entry, index) => (
          <li key={entry.id} className="experience-card" {...m.scene()}>
            <div className="experience-card-year"><span>{yearOf(entry.period)}</span><span>{entry.period}</span></div>
            <RoleCard entry={entry} onOpenStory={open(entry, index)} labels={labels} entered />
          </li>
        ))}
      </ol>
    </>
  );
}
