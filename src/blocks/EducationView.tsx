import type { CSSProperties } from "react";
import type { EducationChapter } from "../app/domain/portfolioData.ts";
import { useMotion } from "../engine/motion.ts";
import { Odometer } from "../primitives/CountUp.tsx";
import { educationChapterMotion, educationIndicatorHeight, educationMarkerTravel } from "../educationMotion.ts";
import type { EducationProps } from "./Education.tsx";

// Two education chapters through a pinned, scrubbed track (B08, makeoverTaskList.md M2.7, 120 svh): the year between
// them rolls from the first chapter's start to the second's like an odometer, the chapters cross at different depths
// (0.8× and 1.2×) and the marker runs down the rule. Phones, short screens and reduced motion: no pin, chapters stacked.

export default function Education({ label, chapters }: EducationProps) {
  const m = useMotion();
  return (
    <div className="about-education">
      <p className="about-education-label">{label}</p>
      <div className="education-track pinned-track" data-pin-phone="off" style={{ "--pin-length": "120svh" } as CSSProperties} {...m.scene("pinned")}>
        <div className="education-sticky pinned-stage">
          <div className="education-grid">
            {chapters.map((chapter, index) => {
              const motion = educationChapterMotion(index as 0 | 1);
              return (
                <div key={chapter.id} className="education-chapter scroll-layer" {...m.layer({ y: motion.y, opacity: motion.opacity, damping: "0.14", strength: index === 0 ? "0.8" : "1.2" })}>
                  <p className="education-chapter-index">0{index + 1} / {chapter.chapterLabel}</p>
                  <div className="education-year">
                    <span>{chapter.yearStart}</span>
                    <span className="education-year-rule" aria-hidden="true" />
                    <span>{chapter.yearEnd.slice(-2)}</span>
                  </div>
                  <h3 className="education-institution">{chapter.institution}</h3>
                  <p className="education-subline">{chapter.degreeShort} · {chapter.field}</p>
                  <ul className="education-meta">
                    <li><span className="education-meta-label">{chapter.metaPrimary.label}</span><span className="education-meta-value">{chapter.metaPrimary.value}</span></li>
                    <li><span className="education-meta-label">{chapter.metaSecondary.label}</span><span className="education-meta-value">{chapter.metaSecondary.value}</span></li>
                  </ul>
                </div>
              );
            })}
            <div className="education-indicator" style={{ "--indicator-height": `${educationIndicatorHeight}px` } as CSSProperties} aria-hidden="true">
              {chapters.length === 2 && /^\d{4}$/.test(String(chapters[0]!.yearStart)) && /^\d{4}$/.test(String(chapters[1]!.yearStart)) && <Odometer value={String(chapters[1]!.yearStart)} from={String(chapters[0]!.yearStart)} className="education-roll" />}
              <span className="education-indicator-track" />
              <span className="education-indicator-dot scroll-layer" {...m.layer({ y: educationMarkerTravel, damping: "0.16" })} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

