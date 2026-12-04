import { useMemo, useState } from "react";
import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, text } from "../registry/props.ts";
import { cx } from "../engine/motion.ts";

type Discipline = Portfolio["disciplines"][number];
type Project = PortfolioProjectView;
type MatrixCell = { discipline: Discipline; project: Project; evidence: Project["metadata"]["evidence"] };
type ActiveCell = { disciplineId: string; projectSlug?: string };

const props = z.object({
  disciplines: entities<Discipline>(),
  projects: entities<Project>(),
  labels: entity<Portfolio["labels"]>(),
  caption: text,
  projectOpenLabel: text,
  legendEvidence: text,
  legendTagged: text,
});

function detailFor(cell: MatrixCell, labels: Portfolio["labels"], projectOpenLabel: string): string {
  const text = cell.evidence.length
    ? cell.evidence.map((item) => `${item.text}${item.evidence ? ` ${labels.evidence[item.evidence]}` : ""}`).join(" · ")
    : labels.legendTagged;
  return `${cell.discipline.label} · ${cell.project.metadata.title} — ${text} ${projectOpenLabel}`;
}

function EngineeringMatrix({ disciplines, projects, labels, caption, projectOpenLabel, legendEvidence, legendTagged, actions }: BlockProps<z.infer<typeof props>>) {
  const [active, setActive] = useState<ActiveCell | null>(null);
  const cells = useMemo(() => disciplines.map((discipline) => projects.flatMap((project) => {
    const evidence = project.metadata.evidence.filter((item) => item.discipline === discipline.id);
    const tagged = project.metadata.disciplines.includes(discipline.id);
    return tagged || evidence.length ? [{ discipline, project, evidence }] : [];
  })), [disciplines, projects]);

  const emphasis = (disciplineId: string, projectSlug?: string): "self" | "related" | "muted" | undefined => {
    if (!active) return undefined;
    if (active.disciplineId === disciplineId && active.projectSlug === projectSlug) return "self";
    if (active.disciplineId === disciplineId || (projectSlug !== undefined && active.projectSlug === projectSlug)) return "related";
    return "muted";
  };
  const getCell = (disciplineId: string, projectSlug: string) => cells.flat().find((cell) => cell.discipline.id === disciplineId && cell.project.metadata.slug === projectSlug);
  const activeCell = active?.projectSlug ? getCell(active.disciplineId, active.projectSlug) : undefined;
  const activeDiscipline = disciplines.find((discipline) => discipline.id === active?.disciplineId);
  const detail = activeCell
    ? detailFor(activeCell, labels, projectOpenLabel)
    : activeDiscipline?.summary ?? "";

  const link = (cell: MatrixCell, index: number, compact = false) => {
    const payload = { item: cell.project, index };
    const status = cell.evidence.length ? "written" : "tagged";
    const ariaLabel = `${cell.project.metadata.title} · ${cell.discipline.label} · ${cell.evidence.length ? cell.evidence.map((item) => `${item.text}${item.evidence ? ` · ${labels.evidence[item.evidence]}` : ""}`).join(" · ") : legendTagged} · ${projectOpenLabel}`;
    return (
      <a
        className={cx("engineering-matrix-cell", compact && "engineering-matrix-mobile-link")}
        href={actions.href("onItemOpen", payload)}
        onClick={actions.link("onItemOpen", payload)}
        onMouseEnter={() => setActive({ disciplineId: cell.discipline.id, projectSlug: cell.project.metadata.slug })}
        onFocus={() => setActive({ disciplineId: cell.discipline.id, projectSlug: cell.project.metadata.slug })}
        data-status={status}
        data-emphasis={emphasis(cell.discipline.id, cell.project.metadata.slug)}
        aria-label={ariaLabel}
        key={`${cell.discipline.id}:${cell.project.metadata.slug}`}
      >
        {compact ? <><span>{cell.project.metadata.title}</span><span>{cell.evidence.length ? cell.evidence.map((item) => `${item.text}${item.evidence ? ` · ${labels.evidence[item.evidence]}` : ""}`).join(" · ") : legendTagged}</span></> : <span aria-hidden="true" />}
      </a>
    );
  };

  return (
    <div
      className="engineering-matrix"
      onMouseLeave={() => setActive(null)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActive(null); }}
    >
      <div className="engineering-matrix-desktop">
        <table>
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>
              <th scope="col"><span className="visually-hidden">Discipline</span></th>
              {projects.map((project) => (
                <th scope="col" key={project.metadata.slug} data-emphasis={emphasis(active?.disciplineId ?? "", project.metadata.slug)}>
                  {project.metadata.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {disciplines.map((discipline) => (
              <tr key={discipline.id} data-emphasis={emphasis(discipline.id)}>
                <th scope="row" data-emphasis={emphasis(discipline.id)}>
                  <button type="button" className="engineering-matrix-discipline" onMouseEnter={() => setActive({ disciplineId: discipline.id })} onFocus={() => setActive({ disciplineId: discipline.id })}>
                    {discipline.label}
                  </button>
                </th>
                {projects.map((project, index) => {
                  const cell = getCell(discipline.id, project.metadata.slug);
                  return <td key={project.metadata.slug}>{cell ? link(cell, index) : <span className="engineering-matrix-empty" aria-hidden="true" />}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="engineering-matrix-mobile">
        {disciplines.map((discipline, disciplineIndex) => (
          <section className="engineering-matrix-discipline-group" key={discipline.id}>
            <h3>{discipline.label}</h3>
            <p>{discipline.summary}</p>
            <ul>{(cells[disciplineIndex] ?? []).map((cell) => <li key={cell.project.metadata.slug}>{link(cell, projects.indexOf(cell.project), true)}</li>)}</ul>
          </section>
        ))}
      </div>

      <p className="engineering-matrix-detail" aria-live="polite" aria-atomic="true">{detail}</p>
      <ul className="engineering-matrix-legend" aria-label={`${legendEvidence} and ${legendTagged}`}>
        <li><span className="engineering-matrix-mark" data-status="written" aria-hidden="true" />{legendEvidence}</li>
        <li><span className="engineering-matrix-mark" data-status="tagged" aria-hidden="true" />{legendTagged}</li>
      </ul>
    </div>
  );
}

export const engineeringMatrix = defineComponent({
  props,
  component: EngineeringMatrix,
  triggers: ["onItemOpen"],
});
