import { useEffect, useRef, useState, type CSSProperties } from "react";
import { countEase, formatCountable, parseCountable } from "../engine/countable.ts";

// A number that counts up once when it first comes into view (B00). Screen readers get the final text only: the moving
// copy is hidden from them. Reduced motion, Save-Data or a value without a single number show the final text at once.

const DURATION = 1100;

export function CountUp({ value, className }: { value: string; className?: string }) {
  const countable = parseCountable(value);
  const ref = useRef<HTMLSpanElement>(null);
  // The final text until the count really starts: a count that never gets its frames (a background tab, an observer
  // that never fires) must not leave the number stuck at 0 or half-way.
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const element = ref.current;
    if (!countable || !element || typeof IntersectionObserver === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || document.visibilityState !== "visible") return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const progress = (now - start) / DURATION;
        if (progress >= 1) { setShown(value); return; }
        setShown(formatCountable(countable, countEase(progress)));
        frame = requestAnimationFrame(tick);
      };
      setShown(formatCountable(countable, 0));
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    observer.observe(element);
    const onHide = () => { if (document.visibilityState === "hidden") { cancelAnimationFrame(frame); setShown(value); } };
    document.addEventListener("visibilitychange", onHide);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", onHide); setShown(value); };
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true" className="count-up-digits">{shown}</span>
      <span className="visually-hidden">{value}</span>
    </span>
  );
}

/**
 * Rolling digits (B04, B08): each digit is a column 0–9. With `scrub` (the default) the columns move from `from` to
 * `value` with their scene's `--scene-progress`; without it they sit on `value` and roll by transition whenever it
 * changes. The text is read as written; the columns are decorative.
 */
export function Odometer({ value, from, scrub = true, className }: { value: string; from?: string; scrub?: boolean; className?: string }) {
  const start = from === undefined ? value : from.padStart(value.length, "0");
  const style = scrub ? undefined : ({ "--odometer-progress": 1 } as CSSProperties);
  return (
    <span className={className ? `odometer ${className}` : "odometer"} style={style}>
      <span className="odometer-digits" aria-hidden="true">
        {[...value].map((character, index) => /\d/.test(character)
          ? <span key={index} className="odometer-digit" style={{ "--odometer-from": Number(/\d/.test(start[index] ?? "") ? start[index] : character), "--odometer-to": Number(character) } as CSSProperties}>
              <span className="odometer-column">{"0123456789".split("").map((digit) => <span key={digit}>{digit}</span>)}</span>
            </span>
          : <span key={index}>{character}</span>)}
      </span>
      <span className="visually-hidden">{value}</span>
    </span>
  );
}
