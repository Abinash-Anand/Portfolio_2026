import { Fragment, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { Portfolio, PortfolioResult } from "../app/domain/portfolioData.ts";
import type { CaseStudy, CaseStudySection as CaseStudySectionData, CaseStudyVisual } from "../app/domain/caseStudy.ts";
import type { ProjectLayer } from "../app/domain/repositoryProject.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import type { NodeActions } from "../engine/actions.ts";
import { cx } from "../engine/motion.ts";
import { hasProjectSummary } from "./ProjectList.tsx";

// A project's case study in the standard parts (redesign SPEC §2.1): cover, results, then brief, architecture with
// its layer chapters, decisions, principles and learnings, each listed in a sticky contents index that follows the
// overlay's scroll (§2.4), and the next project. A part without content is left out, index entry included.
// Loaded on demand (CaseStudy.tsx) so the case study does not weigh on the first page load.

type Project = PortfolioProjectView;
export type CaseStudyViewProps = {
  readonly project: Project;
  readonly detail: Portfolio["projectDetail"];
  readonly labels: Portfolio["labels"];
  readonly projects?: readonly Project[];
  readonly results?: readonly PortfolioResult[];
  readonly actions: NodeActions;
};

type GraphVisual = Extract<CaseStudyVisual, { kind: "architecture-diagram" | "request-flow" | "data-flow" | "component-map" | "deployment-topology" }>;
const graphKinds = ["architecture-diagram", "request-flow", "data-flow", "component-map", "deployment-topology"];

function Paragraphs({ section }: { section: CaseStudySectionData }) {
  return <>{section.title && <h4>{section.title}</h4>}{section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</>;
}

/** A graph-shaped case-study visual, for projects without architecture tiers. */
function CaseStudyDiagram({ visual, labels }: { visual: GraphVisual; labels: Portfolio["projectDetail"]["architecture"] }) {
  const [active, setActive] = useState<string | null>(null);
  const activeNode = visual.nodes.find((node) => node.id === active);
  return (
    <div className="cs-diagram">
      <p className="cs-visual-caption">{visual.description}</p>
      <div className="cs-diagram-flow">
        {visual.nodes.map((node, index) => (
          <Fragment key={node.id}>
            <button className={cx("cs-diagram-node", active === node.id && "active")} onMouseEnter={() => setActive(node.id)} onFocus={() => setActive(node.id)} onClick={() => setActive(node.id)}>{node.label}</button>
            {index < visual.nodes.length - 1 && <span aria-hidden="true">→</span>}
          </Fragment>
        ))}
      </div>
      {activeNode?.responsibility && <p className="cs-diagram-description"><span>{labels.activeLabel}</span>{activeNode.responsibility}</p>}
    </div>
  );
}

function OtherVisual({ visual }: { visual: CaseStudyVisual }) {
  if (visual.kind === "code-excerpt") return <div className="cs-visual"><p className="cs-visual-caption">{visual.description}</p><pre className="cs-code"><code>{visual.code}</code></pre></div>;
  if (visual.kind === "terminal-excerpt") return <div className="cs-visual"><p className="cs-visual-caption">{visual.description}</p><pre className="cs-code">{visual.commands.map((command) => `$ ${command}\n`).join("")}{visual.output}</pre></div>;
  if (visual.kind === "ui-evidence") return <div className="cs-visual"><img className="cs-visual-image" src={visual.assetPath} alt={visual.alt} loading="lazy" />{visual.caption && <p className="cs-visual-caption">{visual.caption}</p>}</div>;
  return null;
}

export function LayerChapter({ layer }: { layer: ProjectLayer }) {
  return (
    <div className="cs-layer">
      <p className="cs-layer-name">{layer.name}</p>
      <h4 className="cs-layer-title">{layer.title}</h4>
      <p className="cs-layer-what">{layer.what}</p>
      {layer.stack && layer.stack.length > 0 && <ul className="cs-chips">{layer.stack.map((item) => <li key={item}>{item}</li>)}</ul>}
      {layer.points && layer.points.length > 0 && <ul className="cs-points">{layer.points.map((point) => <li key={point}>{point}</li>)}</ul>}
      {layer.code && <pre className="cs-code"><code>{layer.code}</code></pre>}
    </div>
  );
}

type Part = { readonly id: string; readonly label: string; readonly sub?: boolean };

/** Scrolls the overlay (the case study's own scroll container) to an element, below the sticky bars. */
function scrollToPart(element: HTMLElement | null) {
  const root = element?.closest<HTMLElement>(".overlay-scroll");
  if (!element || !root) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const index = root.querySelector<HTMLElement>(".cs-index");
  const offset = (index && getComputedStyle(index).position === "sticky" && index.getBoundingClientRect().height < 120 ? index.getBoundingClientRect().height : 0) + 24;
  root.scrollTo({ top: element.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - offset, behavior: reduced ? "auto" : "smooth" });
  element.focus({ preventScroll: true });
}

export function useActivePart(container: React.RefObject<HTMLElement | null>, ids: readonly string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const element = container.current;
    const root = element?.closest<HTMLElement>(".overlay-scroll");
    if (!element || !root) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // At the end of the scroll the last parts can never reach the 40% line: the last one in view is current then.
      const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 2;
      const line = root.getBoundingClientRect().top + (atEnd ? root.clientHeight : root.clientHeight * 0.4);
      let current = ids[0];
      for (const part of element.querySelectorAll<HTMLElement>("[data-part]")) if (part.getBoundingClientRect().top < line) current = part.dataset.part!;
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    root.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => { root.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, [container, ids]);
  return active;
}

export function ContentsIndex({ parts, active, label }: { parts: readonly Part[]; active: string; label: string }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // Phone chip bar: keep the active chip in view by scrolling the bar itself (never the page).
    const bar = list.current;
    const chip = bar?.querySelector<HTMLElement>(`[data-to="${active}"]`)?.offsetParent ? bar!.querySelector<HTMLElement>(`[data-to="${active}"]`) : bar?.querySelector<HTMLElement>("[data-parent-current]");
    if (!bar || !chip || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollLeft = chip.offsetLeft - bar.clientWidth / 2 + chip.offsetWidth / 2;
  }, [active]);
  const go = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    scrollToPart(event.currentTarget.closest("article")?.querySelector<HTMLElement>(`[data-part="${id}"]`) ?? null);
  };
  return (
    <nav className="cs-index" aria-label={label}>
      <p className="cs-index-label">{label}</p>
      <ol ref={list}>
        {parts.map((part, position) => {
          // The parent of the active sub-entry is marked too: the phone chip bar hides sub-entries.
          const activeIndex = parts.findIndex((item) => item.id === active);
          let parent = activeIndex;
          while (parent >= 0 && parts[parent]?.sub) parent -= 1;
          const parentOfActive = Boolean(parts[activeIndex]?.sub) && parent === position;
          return (
            <li key={part.id} className={cx(part.sub && "cs-index-sub")}>
              <a href={`#part-${part.id}`} data-to={part.id} data-parent-current={parentOfActive || undefined} aria-current={active === part.id ? "location" : undefined} onClick={(event) => go(event, part.id)}>{part.label}</a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PartSection({ id, title, children }: { id: string; title?: string; children: ReactNode }) {
  return <section className="cs-part" id={`part-${id}`} data-part={id} tabIndex={-1} aria-label={title}>{title && <h3 className="cs-part-title">{title}</h3>}{children}</section>;
}

/** The architecture part: a map of the tiers next to the layer chapters (E.5 turns the map into the exploded stack). */
function Architecture({ project, labels, caseStudy, detail }: { project: Project; labels: Portfolio["labels"]["caseStudy"]; caseStudy?: CaseStudy; detail: Portfolio["projectDetail"] }) {
  const { tiers = [], layers = [] } = project.metadata;
  const graphs = caseStudy?.visuals?.filter((visual): visual is GraphVisual => graphKinds.includes(visual.kind)) ?? [];
  const others = caseStudy?.visuals?.filter((visual) => !graphKinds.includes(visual.kind)) ?? [];
  const tierOf = (id: string) => tiers.findIndex((tier) => tier.components.some((component) => component.layer === id));
  const ordered = [...layers].sort((first, second) => tierOf(first.id) - tierOf(second.id));
  const jump = (id: string) => (event: MouseEvent<HTMLButtonElement>) => scrollToPart(event.currentTarget.closest("article")?.querySelector<HTMLElement>(`[data-part="${id}"]`) ?? null);
  return (
    <>
      {caseStudy?.architecture && <div className="cs-prose"><Paragraphs section={caseStudy.architecture} /></div>}
      {tiers.length > 0 ? (
        <div className="cs-stage">
          <div className="cs-stage-visual">
            <ol className="cs-tiers">
              {tiers.map((tier) => (
                <li key={tier.name} className={cx("cs-tier", tier.infra && "cs-tier-infra")}>
                  <span className="cs-tier-name">{tier.name}</span>
                  <span className="cs-tier-parts">
                    {tier.components.map((component) => component.layer
                      ? <button key={component.label} type="button" className="cs-tier-part" onClick={jump(component.layer)}>{component.label}{component.detail && <small>{component.detail}</small>}</button>
                      : <span key={component.label} className="cs-tier-part">{component.label}{component.detail && <small>{component.detail}</small>}</span>)}
                  </span>
                  {tier.link && <span className="cs-tier-link">{tier.link}</span>}
                </li>
              ))}
            </ol>
          </div>
          <div className="cs-chapters">
            {ordered.map((layer, index) => {
              const tier = tiers[tierOf(layer.id)];
              const first = index === 0 || tierOf(ordered[index - 1]!.id) !== tierOf(layer.id);
              return (
                <div className="cs-chapter" key={layer.id} data-part={layer.id} tabIndex={-1}>
                  {first && tier && <p className="cs-chapter-tier">{`${tier.name} ${labels.layerSuffix}`}</p>}
                  <LayerChapter layer={layer} />
                </div>
              );
            })}
          </div>
        </div>
      ) : graphs.map((visual) => <CaseStudyDiagram key={visual.id} visual={visual} labels={detail.architecture} />)}
      {tiers.length === 0 && graphs.length === 0 && project.narrative.architecture.length > 0 && (
        <ol className="cs-flow">{project.narrative.architecture.map((node) => <li key={node}>{node}</li>)}</ol>
      )}
      {tiers.length === 0 && caseStudy?.implementation && <div className="cs-prose"><Paragraphs section={caseStudy.implementation} /></div>}
      {others.map((visual) => <OtherVisual key={visual.id} visual={visual} />)}
    </>
  );
}

export default function CaseStudyView({ project, detail, labels, projects = [], results = [], actions }: CaseStudyViewProps) {
  const article = useRef<HTMLElement>(null);
  const l = labels.caseStudy;
  const { metadata } = project;
  const caseStudy = project.caseStudy;
  const ownResults = results.filter((result) => result.source.kind === "project" && result.source.id === metadata.slug).slice(0, 3);
  const headline = ownResults.length === 0 && metadata.result ? [{ value: metadata.result.value, label: metadata.result.label }] : ownResults;
  const problem = caseStudy?.problem ?? (project.narrative.problem ? { paragraphs: [project.narrative.problem] } : undefined);
  const constraints = caseStudy?.constraints ?? [];
  const hasArchitecture = Boolean(metadata.tiers?.length || caseStudy?.visuals?.length || project.narrative.architecture.length || caseStudy?.architecture);
  const decisions = caseStudy?.technicalDecisions ?? [];
  const principles = metadata.principles ?? [];
  const learnings = caseStudy?.learnings ?? [];
  const tierOf = (id: string) => (metadata.tiers ?? []).findIndex((tier) => tier.components.some((component) => component.layer === id));
  const layers = metadata.tiers?.length ? [...(metadata.layers ?? [])].sort((first, second) => tierOf(first.id) - tierOf(second.id)) : [];
  const parts: Part[] = [
    ...(problem || caseStudy?.context || caseStudy?.role || constraints.length ? [{ id: "brief", label: l.problem }] : []),
    ...(hasArchitecture ? [{ id: "architecture", label: l.architecture }, ...layers.map((layer) => ({ id: layer.id, label: layer.name, sub: true }))] : []),
    ...(decisions.length ? [{ id: "decisions", label: l.decisions }] : []),
    ...(principles.length ? [{ id: "principles", label: l.principles }] : []),
    ...(learnings.length ? [{ id: "learnings", label: l.learnings }] : []),
  ];
  const ids = parts.map((part) => part.id);
  const active = useActivePart(article, ids);
  const listed = projects.filter(hasProjectSummary);
  const next = listed.length > 1 ? listed[(listed.findIndex((item) => item.metadata.slug === metadata.slug) + 1) % listed.length] : undefined;
  const nextPayload = next ? { item: next, index: listed.indexOf(next) } : undefined;
  const links = caseStudy?.links ?? metadata.links ?? [];
  return (
    <article className="project-detail cs" ref={article}>
      <header className="cs-cover">
        <p className="cs-label">{[metadata.kicker ?? metadata.category, metadata.year].filter(Boolean).join(" · ")}</p>
        <h2 className="detail-title">{metadata.title}</h2>
        {(metadata.outcome ?? metadata.description) && <p className="cs-outcome">{metadata.outcome ?? metadata.description}</p>}
        <dl className="cs-meta">
          {metadata.role && <><dt>{l.role}</dt><dd>{metadata.role}</dd></>}
          {metadata.stack.length > 0 && <><dt>{l.stack}</dt><dd>{metadata.stack.join(", ")}</dd></>}
        </dl>
        {links.length > 0 && <ul className="cs-cover-links">{links.map((link) => <li key={link.href}><a href={link.href} target="_blank" rel="noopener noreferrer">{`${link.label} ↗`}</a></li>)}</ul>}
      </header>
      {headline.length > 0 && <ul className="cs-results">{headline.map((result) => <li key={`${result.value}-${result.label}`}><b>{result.value}</b><span>{result.label}</span></li>)}</ul>}
      <div className={cx("cs-body", parts.length === 0 && "cs-body-single")}>
        {parts.length > 0 && <ContentsIndex parts={parts} active={active ?? ids[0]!} label={l.contents} />}
        <div className="cs-parts">
          {ids.includes("brief") && (
            <PartSection id="brief" title={l.problem}>
              <div className="cs-two">
                {problem && <div className="cs-prose"><p className="cs-kicker">{detail.decisionLabels[0]}</p><Paragraphs section={problem} /></div>}
                <div>
                  {caseStudy?.context && <div className="cs-prose"><p className="cs-kicker">{l.context}</p><Paragraphs section={caseStudy.context} /></div>}
                  {caseStudy?.role && <div className="cs-prose"><p className="cs-kicker">{l.myRole}</p><Paragraphs section={caseStudy.role} /></div>}
                </div>
              </div>
              {constraints.length > 0 && <ul className="cs-constraints" aria-label={l.constraints}>{constraints.map((constraint, index) => <li key={index}>{constraint.title && <b>{constraint.title}</b>}{constraint.paragraphs.join(" ")}</li>)}</ul>}
            </PartSection>
          )}
          {hasArchitecture && <PartSection id="architecture" title={l.architecture}><Architecture project={project} labels={l} caseStudy={caseStudy} detail={detail} /></PartSection>}
          {decisions.length > 0 && (
            <PartSection id="decisions" title={l.decisions}>
              {decisions.map((decision) => (
                <div className="cs-decision" key={decision.id}>
                  <div><h4>{decision.title}</h4><Paragraphs section={decision.decision} /></div>
                  <div>
                    {decision.rationale && <><p className="cs-kicker">{l.why}</p><Paragraphs section={decision.rationale} /></>}
                    {decision.alternatives?.map((alternative) => <p className="cs-considered" key={alternative.approach}>{`${l.considered}: ${alternative.approach}. ${alternative.tradeOff}`}</p>)}
                  </div>
                </div>
              ))}
            </PartSection>
          )}
          {principles.length > 0 && (
            <PartSection id="principles" title={l.principles}>
              <ul className="cs-principles">{principles.map((principle) => <li key={principle.statement}><b>{principle.statement}</b><span>{principle.evidence}</span><small>{principle.where}</small></li>)}</ul>
            </PartSection>
          )}
          {learnings.length > 0 && (
            <PartSection id="learnings" title={l.learnings}>
              <ul className="cs-learnings">{learnings.map((learning, index) => <li key={index}>{learning.title && <b>{learning.title}</b>}{learning.paragraphs.join(" ")}</li>)}</ul>
            </PartSection>
          )}
        </div>
      </div>
      {next && nextPayload && (
        <p className="cs-next"><span>{l.next}</span><a href={actions.href("onNextOpen", nextPayload)} onClick={actions.link("onNextOpen", nextPayload)}>{`${next.metadata.title} →`}</a></p>
      )}
    </article>
  );
}
