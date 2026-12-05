import type { Portfolio, PortfolioResult } from "../app/domain/portfolioData.ts";

type Project = Portfolio["projects"][number];

/** The projects the index hero lists (featured, complete, with a headline result), at most three, in content order. */
export function featuredHeroProjects(projects: readonly Project[]): readonly Project[] {
  return projects.filter((project) => project.metadata.featured && project.metadata.description?.trim() && project.metadata.outcome?.trim() && project.metadata.result).slice(0, 3);
}

/** True when the hero already shows this result (same project, same value), so the results list need not repeat it. */
export function shownInHero(result: PortfolioResult, projects: readonly Project[]): boolean {
  if (result.source.kind !== "project") return false;
  return featuredHeroProjects(projects).some((project) => project.metadata.slug === result.source.id && project.metadata.result?.value.trim() === result.value.trim());
}
