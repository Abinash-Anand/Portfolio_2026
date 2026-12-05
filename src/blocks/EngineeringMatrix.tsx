import { useState } from "react";
import { z } from "zod";
import type { Discipline, Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

// "How I engineer" (SCHEMA_DRIVEN_ARCHITECTURE.md §8.1): disciplines × projects. A filled mark means written evidence
// tagged with that discipline; an outlined mark means the project is tagged with it but has no written evidence yet.
// Each mark links to the project's case study; hover/focus fills the single detail line under the table.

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
  caption: text,
  alsoWorkedOnLabel: text,
});

function EngineeringMatrix({ disciplines, projects, labels, caption, alsoWorkedOnLabel, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const matrix = engineeringMatrix(disciplines, projects);
  const [active, setActive] = useState<{ row: number; column: number } | null>(null);
  const evidenceRows = disciplines.flatMap((discipline, row) => {
    const evidence = projects.flatMap((project, column) => matrix[row]![column]?.level === "evidence" ? [{ project, column, mark: matrix[row]![column]! }] : []);
    return evidence.length ? [{ discipline, row, evidence }] : [];
  });
  const taggedOnly = disciplines.flatMap((discipline, row) => {
    const marks = matrix[row]!;
    return marks.some((mark) => mark?.level === "tagged") && !marks.some((mark) => mark?.level === "evidence") ? [discipline.label] : [];
  });
  const describe = (row: number, column: number) => {
    const mark = matrix[row]![column]!;
    const head = `${disciplines[row]!.label} · ${projects[column]!.metadata.title}`;
    return mark.level === "evidence" ? `${head} — ${mark.text}` : `${head} — ${labels.legendTagged}`;
  };
  const level = (mark: Mark) => (mark.level === "evidence" && mark.evidence ? labels.evidence[mark.evidence] : undefined);
  const link = (row: number, column: number, className: string, children: React.ReactNode) => {
    const project = projects[column]!;
    const mark = matrix[row]![column]!;
    const payload = { item: project, index: column };
    return (
      <a className={className} href={actions.href("onItemOpen", payload)} onClick={actions.link("onItemOpen", payload)}
        aria-label={[describe(row, column), level(mark)].filter(Boolean).join(". ")}
        onMouseEnter={() => setActive({ row, column })} onFocus={() => setActive({ row, column })}>{children}</a>
    );
  };
  const current = active && matrix[active.row]?.[active.column] ? active : null;
  return (
    <div className={cx("engineering", m.reveal)} {...m.scene()} onMouseLeave={() => setActive(null)}>
      <table className="engineering-table" data-active={current ? "" : undefined}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <td />
            {projects.map((project, column) => <th key={project.metadata.slug} scope="col" data-on={current?.column === column ? "" : undefined}>{project.metadata.title}</th>)}
          </tr>
        </thead>
        <tbody>
          {disciplines.map((discipline, row) => (
            <tr key={discipline.id} data-on={current?.row === row ? "" : undefined}>
              <th scope="row">{discipline.label}</th>
              {projects.map((project, column) => {
                const mark = matrix[row]![column];
                return <td key={project.metadata.slug}>{mark && link(row, column, `engineering-mark engineering-mark--${mark.level}`, null)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="engineering-detail" aria-live="polite">
        {current ? <>{describe(current.row, current.column)}{level(matrix[current.row]![current.column]!) && <span className="evidence-label">{level(matrix[current.row]![current.column]!)}</span>}</> : null}
      </p>
      <ul className="engineering-legend" aria-hidden="true">
        <li><span className="engineering-mark engineering-mark--evidence" />{labels.legendEvidence}</li>
        <li><span className="engineering-mark engineering-mark--tagged" />{labels.legendTagged}</li>
      </ul>
      <ul className="engineering-list">
        {evidenceRows.map(({ discipline, row, evidence }) => (
          <li key={discipline.id}>
            <h3>{discipline.label}</h3>
            <p>{discipline.summary}</p>
            <ul>
              {evidence.map(({ project, column, mark }) => (
                  <li key={project.metadata.slug}>
                    {link(row, column, "engineering-line", <>{project.metadata.title} — {mark.text}</>)}
                    {level(mark) && <span className="evidence-label">{level(mark)}</span>}
                  </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {taggedOnly.length > 0 && <p className="engineering-also-worked"><b>{alsoWorkedOnLabel}</b> {taggedOnly.join(", ")}</p>}
    </div>
  );
}

export const engineeringMatrixBlock = defineComponent({ props, component: EngineeringMatrix, triggers: ["onItemOpen"] });
