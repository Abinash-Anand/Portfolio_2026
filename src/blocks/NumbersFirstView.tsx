import type { Portfolio, PortfolioResult } from "../app/domain/portfolioData.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { shownInHero } from "./featuredProjects.ts";
import type { NumbersFirstProps } from "./NumbersFirst.tsx";
import { CountUp } from "../primitives/CountUp.tsx";

type Project = Portfolio["projects"][number];
type Experience = Portfolio["experience"][number];

export default function NumbersFirst({ eyebrow, title, results, projects, experience, limit, skipHeroNumbers, actions }: NumbersFirstProps) {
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
                  <b><CountUp value={result.value} /></b><span>{result.label}</span><small>{source} <span aria-hidden="true">↗</span></small>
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
                <b><CountUp value={result.value} /></b><span>{result.label}</span><small>{source} <span aria-hidden="true">↗</span></small>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

