import { useEffect, useRef, useState, type CSSProperties } from "react";
import { z } from "zod";
import type { Experience as ExperienceEntry, Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";

// A sticky, scroll-stepped year selector paired with the active entry. One 40svh marker per entry sets the shorter
// scroll runway; equal-height step markers are watched by an IntersectionObserver (not a competing scroll
// loop) to decide which year is active. "Read full story" reports `onOpenStory` with the entry.

const props = z.object({
  entries: entities<ExperienceEntry>(),
  labels: entity<Portfolio["labels"]>(),
});

const EXPERIENCE_STEP_SVH = 40;

function experienceStartYear(period: string): string {
  return /\d{4}/.exec(period)?.[0] ?? period;
}

function ExperiencePanel({ entry, onOpenStory, labels }: { entry: ExperienceEntry; onOpenStory: () => void; labels: Portfolio["labels"] }) {
  const isFirstRender = useRef(true);
  const [entered, setEntered] = useState(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    setEntered(false);
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [entry.id]);
  return (
    <div className={`experience-panel${entered ? " is-entered" : ""}`}>
      <span className="experience-panel-period">{entry.period}</span>
      <h3 className="experience-panel-company">{entry.company}</h3>
      <p className="experience-panel-role">{entry.role}</p>
      <p className="experience-panel-tech">{entry.tech}</p>
      <p className="experience-panel-description">{entry.description}</p>
      {entry.highlights && entry.highlights.length > 0 && (
        <ul className="experience-panel-highlights">{entry.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
      )}
      <button type="button" className="experience-panel-expand" onClick={onOpenStory} data-cursor={labels.experienceCursor}>{labels.experienceExpand}<b>↗</b></button>
    </div>
  );
}

function ExperienceTimeline({ entries, labels, actions }: BlockProps<z.infer<typeof props>>) {
  const total = entries.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const steps = [...track.querySelectorAll<HTMLElement>("[data-experience-step]")];
    const observer = new IntersectionObserver(
      (observed) => observed.forEach((entry) => {
        if (entry.isIntersecting) setActiveIndex(Number((entry.target as HTMLElement).dataset.experienceStep));
      }),
      { rootMargin: "-35% 0px -65%", threshold: 0 }, // a line at 35%: inside a 40svh step jumped to by anchor (top) or centred by a year click
    );
    steps.forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, [total]);
  const active = entries[activeIndex]!;
  const jumpTo = (index: number) => {
    const step = trackRef.current?.querySelector<HTMLElement>(`[data-experience-step="${index}"]`);
    if (step && step.offsetParent !== null) {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      step.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    } else {
      setActiveIndex(index);
    }
  };
  return (
    <div className="experience-track" ref={trackRef} style={{ height: `${total * EXPERIENCE_STEP_SVH}svh` }}>
      <div className="experience-steps" aria-hidden="true">
        {entries.map((item, index) => <div key={item.id} id={item.id} data-experience-step={index} style={{ height: `${100 / total}%` }} />)}
      </div>
      <div className="experience-sticky">
        <div className="experience-grid">
          <div className="experience-selector" role="group" aria-label={labels.experienceTimelineAria}>
            <div className="experience-years-window">
              <div className="experience-years" style={{ "--active-index": activeIndex } as CSSProperties}>
                {entries.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    className="experience-year"
                    data-distance={index - activeIndex}
                    aria-current={index === activeIndex}
                    onClick={() => jumpTo(index)}
                  >
                    {experienceStartYear(item.period)}
                  </button>
                ))}
              </div>
            </div>
            <span className="experience-selector-hint">{labels.experienceScrollHint}</span>
            <span className="experience-selector-state">0{activeIndex + 1} / 0{total}</span>
          </div>
          <ExperiencePanel entry={active} onOpenStory={() => actions.emit("onOpenStory", { item: active, index: activeIndex })} labels={labels} />
        </div>
      </div>
    </div>
  );
}

export const experienceTimeline = defineComponent({ props, component: ExperienceTimeline, triggers: ["onOpenStory"] });
