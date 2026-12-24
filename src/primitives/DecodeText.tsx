import { useEffect, useRef, useState } from "react";

// Decoding text (2026-12-24, the curved work strip's family): letters resolve left to right out of random glyphs over
// about half a second: once when the text first comes into view ("visible"), or each time `active` turns true
// ("active", e.g. the caption of the card that just reached the centre). The real text never leaves the layout: while
// decoding it is only made transparent and the glyphs are an overlay on top, so a wider scramble can never re-wrap a
// heading and shift the page. Screen readers read the real text only (the overlay is aria-hidden); reduced motion shows
// the text at once; the server render is the plain text. A short one-off tween, like CountUp.

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#";
const DURATION = 520;

export function DecodeText({ text, play = "visible", active = false, className }: { text: string; play?: "visible" | "active"; active?: boolean; className?: string }) {
  const [glyphs, setGlyphs] = useState<string | null>(null);
  const root = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const element = root.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) { setGlyphs(null); return; }
    let frame = 0;
    const run = () => {
      const started = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - started) / DURATION);
        setGlyphs(progress < 1 ? [...text].map((char, i) => (char === " " || i / text.length < progress ? char : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join("") : null);
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    if (play === "active") {
      if (first.current) first.current = false;
      else if (active) run();
      return () => { cancelAnimationFrame(frame); setGlyphs(null); };
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { observer.disconnect(); run(); }
    }, { threshold: 0.6 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); setGlyphs(null); };
  }, [text, play, active]);
  return (
    <span ref={root} className={className ? `decode-text ${className}` : "decode-text"} data-decoding={glyphs === null ? undefined : ""}>
      <span className="decode-text-real">{text}</span>
      {glyphs !== null && <span className="decode-text-glyphs" aria-hidden="true">{glyphs}</span>}
    </span>
  );
}
