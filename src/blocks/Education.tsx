import { z } from "zod";
import type { EducationChapter } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

// Education as a compact list (redesign F.5): years and stage, institution, degree, then the two facts in one line.

const props = z.object({
  label: text,
  chapters: entities<EducationChapter>().refine((chapters) => chapters.length === 2, "exactly two chapters"),
});

function Education({ label, chapters }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <div className={cx("about-education", m.reveal)} {...m.scene()}>
      <p className="about-education-label">{label}</p>
      <ol className="education-list">
        {chapters.map((chapter) => (
          <li key={chapter.id} className="education-chapter">
            <p className="education-year">{chapter.yearStart}–{chapter.yearEnd} · {chapter.chapterLabel}</p>
            <h3 className="education-institution">{chapter.institution}</h3>
            <p className="education-subline">{chapter.degreeShort} · {chapter.field}</p>
            <dl className="education-meta">
              {[chapter.metaPrimary, chapter.metaSecondary].map((meta) => (
                <div key={meta.label}><dt>{meta.label}</dt><dd>{meta.value}</dd></div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
    </div>
  );
}

export const education = defineComponent({ props, component: Education });
