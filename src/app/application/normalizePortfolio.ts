import type { Portfolio, PortfolioDocument, PortfolioProjectSource } from "../domain/portfolioData.ts";
import type { PortfolioProject, PortfolioProjectMetadata } from "../domain/portfolioProject.ts";
import { dateKey, formatPeriod, yearOf } from "./periods.ts";

export function normalizeProjectMetadata(source: PortfolioProjectSource): PortfolioProjectMetadata {
  const metadata = source.metadata;
  return {
    slug: source.slug, title: metadata.title ?? source.slug, description: metadata.summary,
    year: metadata.year, category: metadata.category ?? metadata.kicker, role: metadata.role, stack: metadata.stack ?? [],
    kicker: metadata.kicker, highlights: metadata.highlights, order: metadata.order, featured: metadata.featured ?? false, hidden: metadata.hidden ?? false,
    links: metadata.links, caseStudyReference: metadata.caseStudy, technicalVisualReferences: metadata.technicalVisuals,
    repositoryUrl: source.repositoryUrl ?? undefined, liveUrl: source.liveUrl ?? metadata.links?.find(link => link.kind === "demo")?.href,
  };
}
function freeze<Value>(value: Value): Value {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
export function normalizePortfolio(document: PortfolioDocument): Portfolio {
  const projects: PortfolioProject[] = document.projects.filter(source => !source.metadata.hidden).map(source => ({
    metadata: normalizeProjectMetadata(source),
    narrative: source.metadata.narrative ?? {architecture: []},
    visual: source.metadata.visual ?? document.hero.visual,
    implementation: source.metadata.implementation ?? document.projectDetail.implementation,
    caseStudy: source.metadata.caseStudyContent,
  }));
  projects.sort((first, second) => {
    const order = (first.metadata.order ?? Number.MAX_SAFE_INTEGER) - (second.metadata.order ?? Number.MAX_SAFE_INTEGER);
    return order || (first.metadata.slug < second.metadata.slug ? -1 : first.metadata.slug > second.metadata.slug ? 1 : 0);
  });
  // Dates are data; the text the site shows is derived here, newest first, so content never states it twice.
  const experience = [...document.experience]
    .sort((first, second) => dateKey(second.start) - dateKey(first.start))
    .map(entry => ({...entry, period: formatPeriod(entry.start, entry.end, document.labels), tech: entry.technologies.join(" · ")}));
  const education = document.education.map(chapter => ({...chapter, yearStart: yearOf(chapter.start), yearEnd: yearOf(chapter.end)})) as unknown as Portfolio["education"];
  const {projects: _projects, experience: _experience, education: _education, ...content} = document;
  return freeze({...content, projects, experience, education, currentPosition: experience.find(entry => entry.end === null) ?? null});
}
