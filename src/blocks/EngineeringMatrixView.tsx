import { useState } from "react";
import type { Discipline, Portfolio } from "../app/domain/portfolioData.ts";
import { text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { engineeringMatrix, type EngineeringMatrixProps, type Mark } from "./EngineeringMatrix.tsx";

// "How I engineer" (SCHEMA_DRIVEN_ARCHITECTURE.md §8.1): disciplines × projects. A filled mark means written evidence
// tagged with that discipline; an outlined mark means the project is tagged with it but has no written evidence yet.
// Each mark links to the project's case study; hover/focus fills the single detail line under the table.

export default function EngineeringMatrix({ disciplines, projects, labels, caption, actions }: EngineeringMatrixProps) {
  const m = useMotion();
  const matrix = engineeringMatrix(disciplines, projects);
  const [active, setActive] = useState<{ row: number; column: number } | null>(null);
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
        {disciplines.map((discipline, row) => (
          <li key={discipline.id}>
            <h3>{discipline.label}</h3>
            <p>{discipline.summary}</p>
            <ul>
              {projects.map((project, column) => {
                const mark = matrix[row]![column];
                if (!mark) return null;
                return (
                  <li key={project.metadata.slug}>
                    {link(row, column, "engineering-line", <>{project.metadata.title} — {mark.level === "evidence" ? mark.text : labels.legendTagged}</>)}
                    {level(mark) && <span className="evidence-label">{level(mark)}</span>}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

