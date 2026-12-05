import { z } from "zod";
import type { Discipline, Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

// "How I engineer" (SCHEMA_DRIVEN_ARCHITECTURE.md §8.1): disciplines × projects. Evidence means written evidence tagged
// with that discipline; "tagged" means the project is tagged with it but has no written evidence yet.

type Project = Portfolio["projects"][number];
type Labels = Portfolio["labels"];
export type Mark = { readonly level: "evidence" | "tagged"; readonly text?: string; readonly evidence?: keyof Labels["evidence"] };

/** The mark for each discipline × project, or null. Pure: derived only from the project's tags and highlights. */
export function engineeringMatrix(disciplines: readonly Discipline[], projects: readonly Project[]): (Mark | null)[][] {
  return disciplines.map((discipline) => projects.map((project) => {
    const proof = project.metadata.evidence.find((item) => "discipline" in item && item.discipline === discipline.id && "evidence" in item);
    if (proof && "evidence" in proof) return { level: "evidence", text: proof.text, evidence: proof.evidence };
    return project.metadata.disciplines.includes(discipline.id) ? { level: "tagged" } : null;
  }));
}

const props = z.object({
  disciplines: entities<Discipline>(),
  projects: entities<Project>(),
  labels: entity<Labels>(),
  /** Accepted for about pages stored before F.5 (the list needs no table caption). */
  caption: text.optional(),
  alsoWorkedOnLabel: text,
});

// Evidence → A (redesign F.5): one ruled row per piece of written evidence (discipline · what · project · evidence
// level), then every discipline that is only tagged, in one line. Projects without tags or evidence do not appear.
function EngineeringMatrix({ disciplines, projects, labels, alsoWorkedOnLabel, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const matrix = engineeringMatrix(disciplines, projects);
  const rows = disciplines.flatMap((discipline, row) => projects.flatMap((project, column) => {
    const mark = matrix[row]![column];
    return mark?.level === "evidence" ? [{ discipline, project, column, mark }] : [];
  }));
  const taggedOnly = disciplines.flatMap((discipline, row) => {
    const marks = matrix[row]!;
    return marks.some((mark) => mark?.level === "tagged") && !marks.some((mark) => mark?.level === "evidence") ? [discipline.label] : [];
  });
  if (!rows.length && !taggedOnly.length) return null;
  return (
    <div className={cx("engineering", m.reveal)} {...m.scene()}>
      {rows.length > 0 && (
        <ul className="engineering-rows">
          {rows.map(({ discipline, project, column, mark }, index) => {
            const payload = { item: project, index: column };
            const level = mark.evidence ? labels.evidence[mark.evidence] : undefined;
            const first = index === 0 || rows[index - 1]!.discipline.id !== discipline.id;
            return (
              <li key={`${discipline.id}:${project.metadata.slug}`}>
                <h3 className={first ? undefined : "visually-hidden"}>{discipline.label}</h3>
                <p className="engineering-proof">{mark.text}</p>
                <a className="engineering-source" href={actions.href("onItemOpen", payload)} onClick={actions.link("onItemOpen", payload)}>{project.metadata.title} <span aria-hidden="true">→</span></a>
                {level && <span className="evidence-label">{level}</span>}
              </li>
            );
          })}
        </ul>
      )}
      {taggedOnly.length > 0 && <p className="engineering-also-worked"><b>{alsoWorkedOnLabel}</b> {taggedOnly.join(", ")}</p>}
    </div>
  );
}

export const engineeringMatrixBlock = defineComponent({ props, component: EngineeringMatrix, triggers: ["onItemOpen"] });
