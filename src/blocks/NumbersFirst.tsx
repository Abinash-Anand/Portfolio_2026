import { z } from "zod";
import type { Portfolio, PortfolioResult } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { shownInHero } from "./featuredProjects.ts";

type Project = Portfolio["projects"][number];
type Experience = Portfolio["experience"][number];

const props = z.object({
  eyebrow: text,
  title: text,
  results: entities<PortfolioResult>(),
  projects: entities<Project>(),
  experience: entities<Experience>(),
  /** How many results to show, in content order (the owner puts the strongest first). */
  limit: z.number().int().min(1).max(12).default(6),
  /** Leave out a project's number that the index hero already shows. */
  skipHeroNumbers: z.boolean().default(false),
});

function NumbersFirst({ eyebrow, title, results, projects, experience, limit, skipHeroNumbers, actions }: BlockProps<z.infer<typeof props>>) {
  const motion = useMotion();
  const sourced = results.filter((result) => (result.source.kind === "project" ? projects.some((item) => item.metadata.slug === result.source.id) : experience.some((item) => item.id === result.source.id)));
  const shown = sourced.filter((result) => !(skipHeroNumbers && shownInHero(result, projects))).slice(0, limit);
  if (!shown.length) return null;
  return (
    <div className="numbers-first" {...motion.scene()}>
      <header className="numbers-first-header">
        <p className="section-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </header>
      <ul className="results-row">
        {shown.map((result, index) => {
          if (result.source.kind === "project") {
            const project = projects.find((item) => item.metadata.slug === result.source.id);
            if (!project) return null;
            const payload = { item: project, index };
            const source = [project.metadata.title, project.metadata.category].filter(Boolean).join(" · ");
            return (
              <li key={`${result.source.kind}:${result.source.id}:${index}`}>
                <a className={cx("result-item", motion.reveal)} href={actions.href("onProjectOpen", payload)} onClick={actions.link("onProjectOpen", payload)}>
                  <b>{result.value}</b><span>{result.label}</span><small>{source} <span aria-hidden="true">↗</span></small>
                </a>
              </li>
            );
          }
          const entry = experience.find((item) => item.id === result.source.id);
          if (!entry) return null;
          const payload = { item: entry, index };
          const source = [entry.company, entry.role].filter(Boolean).join(" · ");
          return (
            <li key={`${result.source.kind}:${result.source.id}:${index}`}>
              <a className={cx("result-item", motion.reveal)} href={actions.href("onExperienceOpen", payload)} onClick={actions.link("onExperienceOpen", payload)}>
                <b>{result.value}</b><span>{result.label}</span><small>{source} <span aria-hidden="true">↗</span></small>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export const numbersFirst = defineComponent({ props, component: NumbersFirst, triggers: ["onProjectOpen", "onExperienceOpen"] });
