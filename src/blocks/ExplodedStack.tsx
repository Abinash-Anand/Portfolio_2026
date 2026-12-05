import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "../engine/motion.ts";

// Exploded stack (redesign SPEC §2.5): tiers of a system, or moments of an event, as tilted planes. The planes fly in
// once when the stack comes into view; the gap between them follows the scene engine's `--scene-progress` of the
// enclosing scene (CSS only, no own loop). The plane of the chapter being read is active; choosing a plane brings
// its chapter. Planes are buttons in reading order (top first). With reduced motion they are a flat list.

/** `label` names the plane when its visible text is not a good name on its own; otherwise the text is the name. */
export type StackPlane = { readonly key: string; readonly label?: string; readonly content: ReactNode; readonly infra?: boolean };

export function ExplodedStack({ planes, active, onSelect, hint, variant = "layers" }: {
  planes: readonly StackPlane[];
  active: number;
  onSelect: (index: number) => void;
  hint?: string;
  variant?: "layers" | "photos";
}) {
  const stack = useRef<HTMLDivElement>(null);
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const element = stack.current;
    if (!element || typeof IntersectionObserver === "undefined") { setArrived(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setArrived(true); observer.disconnect(); }
    }, { root: element.closest(".overlay-scroll"), threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div className={cx("cs-stack", `cs-stack-${variant}`, active >= 0 && "has-active")} ref={stack}>
      <div className={cx("cs-planes", arrived && "is-arrived")}>
        {planes.map((plane, index) => (
          <button
            key={plane.key}
            type="button"
            className={cx("cs-plane", plane.infra && "cs-plane-infra", index === active && "is-active")}
            style={{ "--i": planes.length - 1 - index } as CSSProperties}
            aria-pressed={index === active}
            aria-label={plane.label}
            onClick={() => onSelect(index)}
          >{plane.content}</button>
        ))}
      </div>
      {hint && <p className="cs-stack-hint">{hint}</p>}
    </div>
  );
}
