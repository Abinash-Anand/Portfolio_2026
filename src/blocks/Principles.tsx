import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import type { EngineeringPrinciple } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

// A decision-lens selector (an accessible manual-activation tablist) paired with the active principle's statement
// and evidence. Direct selection only: scrolling never changes the selected principle.

const props = z.object({
  principles: entities<EngineeringPrinciple>(),
  label: text,
  /** Which principle is selected first (0-based). */
  initialIndex: z.number().int().min(0),
});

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
      <h3 className="principle-statement">{principle.statement}</h3>
      <p className="principle-explanation">{principle.explanation}</p>
      <ul className="principle-evidence">
        {principle.evidence.map((item) => (
          <li key={item.label}>
            <span className="principle-evidence-label">{item.label}</span>
            <span className="principle-evidence-descriptor">{item.descriptor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Principles({ principles, label, initialIndex }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const [activeIndex, setActiveIndex] = useState(Math.min(initialIndex, principles.length - 1));
  const active = principles[activeIndex]!;
  return (
    <div className={cx("principle-layout", m.reveal, "scroll-layer")} {...m.layer({ y: "14,0,-12", opacity: "0.4,1,0.45" })}>
      <PrincipleSelector principles={principles} activeIndex={activeIndex} onSelect={setActiveIndex} aria={label} />
      <PrincipleContent principle={active} />
    </div>
  );
}

export const principles = defineComponent({ props, component: Principles });
