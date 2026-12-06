import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { EngineeringPrinciple } from "../app/domain/portfolioData.ts";
import { cx, useMotion } from "../engine/motion.ts";
import type { PrinciplesProps } from "./Principles.tsx";

// A decision-lens selector (an accessible manual-activation tablist) paired with the active principle's statement and
// evidence. B08 (makeoverTaskList.md M2.7): pinned for 240 svh, the tabs also advance with scroll while pinned (click
// and keys still pick directly); the statement swaps with a masked rise and the facets slide in as small cards.
// Phones, short screens and reduced motion: no pin, direct selection only, tabs as a row of chips.

function PrincipleSelector({ principles, activeIndex, onSelect, aria }: { principles: readonly EngineeringPrinciple[]; activeIndex: number; onSelect: (index: number) => void; aria: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(activeIndex);
  const move = (delta: number) => {
    const next = (focusIndex + delta + principles.length) % principles.length;
    setFocusIndex(next);
    refs.current[next]?.focus();
  };
  return (
    <div className="principle-selector" role="tablist" aria-label={aria} aria-orientation="vertical">
      {principles.map((principle, index) => (
        <button
          key={principle.id}
          ref={(el) => { refs.current[index] = el; }}
          type="button"
          role="tab"
          id={`principle-tab-${principle.id}`}
          aria-selected={index === activeIndex}
          aria-controls={`principle-panel-${principle.id}`}
          tabIndex={index === activeIndex ? 0 : -1}
          className="principle-tab"
          onClick={() => { onSelect(index); setFocusIndex(index); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); move(1); }
            else if (event.key === "ArrowUp") { event.preventDefault(); move(-1); }
            else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(index); }
          }}
        >
          <small className="principle-tab-index">0{index + 1}</small>
          <span className="principle-tab-label">{principle.label}</span>
        </button>
      ))}
    </div>
  );
}

function PrincipleContent({ principle }: { principle: EngineeringPrinciple }) {
  const isFirstRender = useRef(true);
  const [entered, setEntered] = useState(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    setEntered(false);
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [principle.id]);
  return (
    <div id={`principle-panel-${principle.id}`} role="tabpanel" aria-labelledby={`principle-tab-${principle.id}`} tabIndex={0} className={`principle-content${entered ? " is-entered" : ""}`}>
      <h3 className="principle-statement"><span key={principle.id} className="principle-statement-line">{principle.statement}</span></h3>
      <p className="principle-explanation">{principle.explanation}</p>
      <ul className="principle-evidence">
        {principle.evidence.map((item, index) => (
          <li key={item.label} style={{ "--i": index } as CSSProperties}>
            <span className="principle-evidence-label">{item.label}</span>
            <span className="principle-evidence-descriptor">{item.descriptor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Principles({ principles, label, initialIndex }: PrinciplesProps) {
  const m = useMotion();
  const [activeIndex, setActiveIndex] = useState(Math.min(initialIndex, principles.length - 1));
  const trackRef = useRef<HTMLDivElement>(null);
  const total = principles.length;
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        const stage = track.querySelector(".pinned-stage");
        if (entry.isIntersecting && stage && getComputedStyle(stage).position === "sticky") setActiveIndex(Number((entry.target as HTMLElement).dataset.principleStep));
      }),
      { rootMargin: "-50% 0px -50%", threshold: 0 },
    );
    track.querySelectorAll("[data-principle-step]").forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, [total]);
  const active = principles[activeIndex]!;
  return (
    <div className={cx("principle-layout", "pinned-track", m.reveal)} ref={trackRef} data-pin-phone="off" style={{ "--pin-length": "240svh" } as CSSProperties} {...m.scene("pinned")}>
      <div className="principle-steps" aria-hidden="true">
        {principles.map((principle, index) => <div key={principle.id} data-principle-step={index} style={{ height: `${100 / total}%` }} />)}
      </div>
      <div className="principle-stage pinned-stage">
        <PrincipleSelector principles={principles} activeIndex={activeIndex} onSelect={setActiveIndex} aria={label} />
        <PrincipleContent principle={active} />
      </div>
    </div>
  );
}
