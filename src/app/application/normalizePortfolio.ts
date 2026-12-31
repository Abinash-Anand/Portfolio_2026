import type { MediaRef, MediaView, Portfolio, PortfolioDocument, PortfolioProjectSource } from "../domain/portfolioData.ts";
import type { PortfolioProject, PortfolioProjectMetadata } from "../domain/portfolioProject.ts";
import { dateKey, formatPeriod, yearOf } from "./periods.ts";
import { CASE_STUDY_LABELS, SITE_LABELS, WALKTHROUGH_LABELS } from "../../schema/labelDefaults.ts";

export function normalizeProjectMetadata(source: PortfolioProjectSource): PortfolioProjectMetadata {
  const metadata = source.metadata;
  return {
    slug: source.slug, title: metadata.title ?? source.slug, description: metadata.summary,
    year: metadata.year, category: metadata.category ?? metadata.kicker, role: metadata.role, stack: metadata.stack ?? [],
    outcome: metadata.outcome, result: metadata.result, tiers: metadata.tiers, layers: metadata.layers, principles: metadata.principles, media: toMediaView(metadata.media), demo: metadata.demo,
    facts: metadata.facts, walkthroughChapters: metadata.walkthroughChapters,
    screens: metadata.screens, photos: metadata.photos,
    kicker: metadata.kicker,
    highlights: metadata.highlights?.map(item => typeof item === "string" ? item : item.text),
    evidence: (metadata.highlights ?? []).map(item => typeof item === "string" ? {text: item} : item),
    disciplines: metadata.disciplines ?? [], order: metadata.order, featured: metadata.featured ?? false, hidden: metadata.hidden ?? false,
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
  // "Used in": a project reference shows that project's title, so it can never drift from the project itself. A
  // reference to a hidden or deleted project is left out (the site never names a project it does not show).
  const titles = new Map(projects.map(project => [project.metadata.slug, project.metadata.title]));
  const technologies = document.technologies.map(group => ({
    label: group.label,
    items: group.items.map(item => {
      const uses = item.usedIn.filter(use => !("project" in use) || titles.has(use.project));
      return {
        name: item.name,
        depth: item.depth ?? "shipped",
        usedIn: uses.map(use => "project" in use ? titles.get(use.project)! : use.label).join(" · "),
        projects: uses.flatMap(use => "project" in use ? [use.project] : []),
        places: uses.map(use => ("project" in use ? {name: titles.get(use.project)!, project: use.project} : {name: use.label}) as {name: string; project?: string; note?: string}).map((place, index) => (uses[index]!.note ? {...place, note: uses[index]!.note} : place)),
      };
    }),
  }));
  // Events newest first; a related project that is hidden or deleted is not linked.
  const events = [...document.events]
    .sort((first, second) => (first.start < second.start ? 1 : first.start > second.start ? -1 : 0))
    .map(({project, ...event}) => (project && titles.has(project) ? {...event, project} : event))
    .map((event) => ({...event, ...(event.media ? {media: toMediaView(event.media)} : {}), ...(event.moments ? {moments: event.moments.map((moment) => (moment.media ? {...moment, media: toMediaView(moment.media)} : moment))} : {})}));
  // An uploaded CV is served from /files/<filename> (copied there by the build after its checksum is verified).
  const resume = document.resume && ("asset" in document.resume ? {label: document.resume.label, href: `/files/${document.resume.asset.filename}`} : document.resume);
  const {projects: _projects, experience: _experience, education: _education, technologies: _technologies, events: _events, resume: _resume, ...content} = document;
  // Labels added later default when the content predates them (src/schema/labelDefaults.ts).
  const labels = {...SITE_LABELS, ...content.labels, caseStudy: {...WALKTHROUGH_LABELS, ...CASE_STUDY_LABELS, ...content.labels.caseStudy}, event: {...WALKTHROUGH_LABELS, ...content.labels.event}};
  return freeze({...content, labels, results: document.results ?? [], projects, experience, education, technologies, events, resume, currentPosition: experience.find(entry => entry.end === null) ?? null});
}

/** An uploaded image is served from /media/<filename> (copied there by the build after its checksum is verified). */
export function toMediaView(media: MediaRef | undefined): MediaView | undefined {
  if (!media) return undefined;
  if (media.kind === "video") return media;
  const {asset, src, ...rest} = media;
  return {...rest, src: asset ? `/media/${asset.filename}` : src!};
}
