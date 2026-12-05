import type { CSSProperties } from "react";
import { z } from "zod";
import type { EducationChapter } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { useMotion } from "../engine/motion.ts";
import { educationChapterMotion, educationIndicatorHeight, educationMarkerTravel } from "../educationMotion.ts";

// Two education chapters whose emphasis crossfades with scroll through a pinned track, with a progression marker.

const props = z.object({
  label: text,
  chapters: entities<EducationChapter>().refine((chapters) => chapters.length === 2, "exactly two chapters"),
});

function Education({ label, chapters }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <div className="about-education">
      <p className="about-education-label">{label}</p>
      <div className="education-track" {...m.scene()}>
        <div className="education-sticky">
          <div className="education-grid">
            {chapters.map((chapter, index) => {
              const motion = educationChapterMotion(index as 0 | 1);
              return (
                <div key={chapter.id} className="education-chapter scroll-layer" {...m.layer({ y: motion.y, opacity: motion.opacity, damping: "0.14" })}>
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
              <span className="education-indicator-track" />
              <span className="education-indicator-dot scroll-layer" {...m.layer({ y: educationMarkerTravel, damping: "0.16" })} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const education = defineComponent({ props, component: Education });
