import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Experience as ExperienceEntry, Portfolio } from "../app/domain/portfolioData.ts";
import { useMotion } from "../engine/motion.ts";
import { Odometer } from "../primitives/CountUp.tsx";
import type { ExperienceTimelineProps } from "./ExperienceTimeline.tsx";
import { statOf } from "./statChips.ts";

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

export default function ExperienceTimeline(props: ExperienceTimelineProps) {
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
      step.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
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
