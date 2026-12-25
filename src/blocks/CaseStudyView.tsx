import { Fragment, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { endSharedOpen, takeSharedTitle } from "../engine/sharedTitle.ts";
import type { Portfolio, PortfolioResult } from "../app/domain/portfolioData.ts";
import type { CaseStudy, CaseStudySection as CaseStudySectionData, CaseStudyVisual } from "../app/domain/caseStudy.ts";
import type { ProjectLayer, ProjectTier } from "../app/domain/repositoryProject.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import type { NodeActions } from "../engine/actions.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { ExplodedStack } from "./ExplodedStack.tsx";
import { Media } from "./Media.tsx";
import { MediaStage } from "./MediaStage.tsx";
import { hasProjectSummary } from "./ProjectList.tsx";
import { titleFit } from "./titleFit.ts";
import { CountUp } from "../primitives/CountUp.tsx";
import { Frame } from "../primitives/Frame.tsx";

// A project's case study in the standard parts (redesign SPEC §2.1; case-study structure, 2026-12-25): cover with its
// fact sheet, results, the media stage (walkthrough with chapters, screens, photos), then the numbered parts in the
// owner's order (problem, architecture with its layer chapters, decisions, principles, learnings), each listed in a
// sticky contents index that follows the overlay's scroll (§2.4), and the next project. A part without content is left
// out, index entry and number included, so the numbers always run 01, 02, 03 …
// Loaded on demand (CaseStudy.tsx) so the case study does not weigh on the first page load.

type Project = PortfolioProjectView;
export type CaseStudyViewProps = {
  readonly project: Project;
  readonly detail: Portfolio["projectDetail"];
  readonly labels: Portfolio["labels"];
  readonly projects?: readonly Project[];
  readonly results?: readonly PortfolioResult[];
  readonly videoPause?: string;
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
  const m = useMotion();
  if (visual.kind === "code-excerpt") return <div className="cs-visual"><p className="cs-visual-caption">{visual.description}</p><pre className="cs-code"><code>{visual.code}</code></pre></div>;
  if (visual.kind === "terminal-excerpt") return <div className="cs-visual"><p className="cs-visual-caption">{visual.description}</p><pre className="cs-code">{visual.commands.map((command) => `$ ${command}\n`).join("")}{visual.output}</pre></div>;
  if (visual.kind === "ui-evidence") return <div className="cs-visual" {...m.scene()}><span className="cs-visual-zoom"><img className="cs-visual-image scroll-layer" {...m.layer({ scale: "1.08,1,1", damping: "0.16" })} src={visual.assetPath} alt={visual.alt} loading="lazy" /></span>{visual.caption && <p className="cs-visual-caption">{visual.caption}</p>}</div>;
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

type Part = { readonly id: string; readonly label: string; readonly sub?: boolean; readonly number?: string };

/** "01", "02" … for the top-level parts in order; sub-entries (layer chapters) get none. */
export function numberParts(parts: readonly Part[]): Part[] {
  let count = 0;
  return parts.map((part) => (part.sub ? part : { ...part, number: String(++count).padStart(2, "0") }));
}

/** Architecture chapters in tier order: a tier's layer chapters, or a short chapter naming its components. */
type Chapter = { readonly id: string; readonly tier: number; readonly label: string; readonly layer?: ProjectLayer };
export function architectureChapters(tiers: readonly ProjectTier[], layers: readonly ProjectLayer[]): Chapter[] {
  return tiers.flatMap((tier, index) => {
    const own = layers.filter((layer) => tier.components.some((component) => component.layer === layer.id));
    return own.length ? own.map((layer) => ({ id: layer.id, tier: index, label: layer.name, layer })) : [{ id: `tier-${index}`, tier: index, label: tier.name }];
  });
}

/** Scrolls the overlay (the case study's own scroll container) to an element, below the sticky bars. */
export function scrollToPart(element: HTMLElement | null) {
  const root = element?.closest<HTMLElement>(".overlay-scroll");
  if (!element || !root) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const index = root.querySelector<HTMLElement>(".cs-index");
  // Below the overlay's own bar (the scroll container's top padding) and, on phones, the sticky chip bar.
  const bar = parseFloat(getComputedStyle(root).paddingTop) || 0;
  const offset = bar + (index && getComputedStyle(index).position === "sticky" && index.getBoundingClientRect().height < 120 ? index.getBoundingClientRect().height : 0) + 24;
  root.scrollTo({ top: element.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - offset, behavior: reduced ? "auto" : "smooth" });
  element.focus({ preventScroll: true });
  // The chosen part stays current while it is in view, even where the scroll cannot bring it to the reading line.
  element.dispatchEvent(new CustomEvent("cs-pin", { bubbles: true }));
}

export function useActivePart(container: React.RefObject<HTMLElement | null>, ids: readonly string[]) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join("|");
  useEffect(() => {
    const ids = key.split("|");
    const element = container.current;
    const root = element?.closest<HTMLElement>(".overlay-scroll");
    if (!element || !root) return;
    let frame = 0;
    let pinned: HTMLElement | null = null;
    let reached = false;
    const onPin = (event: Event) => { pinned = event.target as HTMLElement; reached = false; setActive(pinned.dataset.part!); };
    const update = () => {
      frame = 0;
      if (pinned) {
        const top = pinned.getBoundingClientRect().top - root.getBoundingClientRect().top;
        const inView = top >= 0 && top < root.clientHeight * 0.6;
        if (inView) reached = true;
        if (inView || !reached) { setActive(pinned.dataset.part!); return; }
        pinned = null;
      }
      // At the end of the scroll the last parts can never reach the 40% line: the last one in view is current then.
      const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 2;
      const line = root.getBoundingClientRect().top + (atEnd ? root.clientHeight : root.clientHeight * 0.4);
      let current = ids[0];
      for (const part of element.querySelectorAll<HTMLElement>("[data-part]")) if (part.getBoundingClientRect().top < line) current = part.dataset.part!;
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    root.addEventListener("scroll", onScroll, { passive: true });
    element.addEventListener("cs-pin", onPin);
    update();
    return () => { root.removeEventListener("scroll", onScroll); element.removeEventListener("cs-pin", onPin); cancelAnimationFrame(frame); };
  }, [container, key]);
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
              <a href={`#part-${part.id}`} data-to={part.id} data-parent-current={parentOfActive || undefined} aria-current={active === part.id ? "location" : undefined} onClick={(event) => go(event, part.id)}>{part.number && <span className="cs-index-number" aria-hidden="true">{part.number}</span>}{part.label}</a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PartSection({ id, title, number, children }: { id: string; title?: string; number?: string; children: ReactNode }) {
  const m = useMotion();
  return (
    <section className="cs-part" id={`part-${id}`} data-part={id} tabIndex={-1} aria-label={title}>
      {number && <p className="cs-part-number" aria-hidden="true">{number}</p>}
      {title && <h3 className="cs-part-title cs-enter" {...m.scene()}>{title}</h3>}
      {children}
    </section>
  );
}

/** The architecture part: the exploded stack of tiers next to the layer chapters (SPEC §2.5). */
function Architecture({ project, labels, caseStudy, detail, chapters, active }: { project: Project; labels: Portfolio["labels"]["caseStudy"]; caseStudy?: CaseStudy; detail: Portfolio["projectDetail"]; chapters: readonly Chapter[]; active: string }) {
  const m = useMotion();
  const article = useRef<HTMLDivElement>(null);
  const { tiers = [] } = project.metadata;
  const graphs = caseStudy?.visuals?.filter((visual): visual is GraphVisual => graphKinds.includes(visual.kind)) ?? [];
  const others = caseStudy?.visuals?.filter((visual) => !graphKinds.includes(visual.kind)) ?? [];
  const activeTier = chapters.find((chapter) => chapter.id === active)?.tier ?? -1;
  const select = (tier: number) => {
    const chapter = chapters.find((item) => item.tier === tier);
    if (chapter) scrollToPart(article.current?.querySelector<HTMLElement>(`[data-part="${chapter.id}"]`) ?? null);
  };
  return (
    <>
      {caseStudy?.architecture && <div className="cs-prose cs-enter" {...m.scene()}><Paragraphs section={caseStudy.architecture} /></div>}
      {tiers.length > 0 ? (
        <div className="cs-stage" ref={article} {...m.scene()}>
          <div className="cs-stage-visual">
            <ExplodedStack
              hint={labels.stackHint}
              active={activeTier}
              onSelect={select}
              planes={tiers.map((tier) => ({
                key: tier.name,
                infra: tier.infra,
                label: `${tier.name} ${labels.layerSuffix}: ${tier.components.map((component) => component.label).join(", ")}`,
                content: (
                  <>
                    <span className="cs-plane-name">{tier.name}</span>
                    <span className="cs-plane-parts">{tier.components.map((component) => <span key={component.label}>{component.label}</span>)}</span>
                    {tier.link && <span className="cs-plane-link">{tier.link}</span>}
                  </>
                ),
              }))}
            />
          </div>
          <div className="cs-chapters">
            {chapters.map((chapter, index) => (
              <div className={cx("cs-chapter", "cs-enter", chapter.tier === activeTier && "is-current")} key={chapter.id} data-part={chapter.id} data-tier={chapter.tier} tabIndex={-1} {...m.scene()}>
                {(index === 0 || chapters[index - 1]!.tier !== chapter.tier) && <p className="cs-chapter-tier">{`${tiers[chapter.tier]!.name} ${labels.layerSuffix}`}</p>}
                {chapter.layer
                  ? <LayerChapter layer={chapter.layer} />
                  : <ul className="cs-chips">{tiers[chapter.tier]!.components.map((component) => <li key={component.label}>{component.label}</li>)}</ul>}
              </div>
            ))}
          </div>
        </div>
      ) : graphs.map((visual) => <CaseStudyDiagram key={visual.id} visual={visual} labels={detail.architecture} />)}
      {tiers.length === 0 && graphs.length === 0 && project.narrative.architecture.length > 0 && (
        <ol className="cs-flow">{project.narrative.architecture.map((node) => <li key={node} className="cs-enter" {...m.scene()}>{node}</li>)}</ol>
      )}
      {tiers.length === 0 && caseStudy?.implementation && <div className="cs-prose"><Paragraphs section={caseStudy.implementation} /></div>}
      {others.map((visual) => <OtherVisual key={visual.id} visual={visual} />)}
    </>
  );
}

/** Moves a copy of the clicked row's title into this page's header (SPEC §2.3, B10: 450 ms), with the Web Animations API. */
export function useSharedTitle(article: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const from = takeSharedTitle();
    const target = article.current?.querySelector<HTMLElement>(".detail-title");
    if (!from || !target) { from?.copy.remove(); endSharedOpen(); return; }
    const to = target.getBoundingClientRect();
    const tokens = getComputedStyle(document.documentElement);
    const { copy } = from;
    target.style.visibility = "hidden";
    const scale = parseFloat(getComputedStyle(target).fontSize) / parseFloat(copy.style.fontSize);
    const animation = copy.animate(
      [{ transform: "none", color: getComputedStyle(copy).color }, { transform: `translate(${to.left - from.rect.left}px, ${to.top - from.rect.top}px) scale(${scale})`, color: getComputedStyle(target).color }],
      { duration: parseFloat(tokens.getPropertyValue("--duration-morph")) || 450, easing: tokens.getPropertyValue("--ease-out").trim() || "ease-out", fill: "forwards" },
    );
    const finish = () => { copy.remove(); target.style.visibility = ""; endSharedOpen(); };
    animation.onfinish = finish;
    animation.oncancel = finish;
    return () => animation.cancel();
  }, [article]);
}

/** A technical decision (B03, M3.1): title and decision always shown; why and what else was considered open on click. */
function Decision({ decision, labels }: { decision: NonNullable<CaseStudy["technicalDecisions"]>[number]; labels: Portfolio["labels"]["caseStudy"] }) {
  const [open, setOpen] = useState(false);
  const more = Boolean(decision.rationale || decision.alternatives?.length);
  const id = `cs-decision-more-${decision.id}`;
  const m = useMotion();
  return (
    <div className={cx("cs-decision", "cs-enter", open && "is-open")} {...m.scene()}>
      <div>
        <h4>{more ? <button type="button" className="cs-decision-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>{decision.title}<i aria-hidden="true">+</i></button> : decision.title}</h4>
        <Paragraphs section={decision.decision} />
      </div>
      {more && (
        <div className="cs-decision-more" id={id}>
          <div className="cs-decision-more-inner">
            {decision.rationale && <><p className="cs-kicker">{labels.why}</p><Paragraphs section={decision.rationale} /></>}
            {decision.alternatives?.map((alternative) => <p className="cs-considered" key={alternative.approach}>{`${labels.considered}: ${alternative.approach}. ${alternative.tradeOff}`}</p>)}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CaseStudyView({ project, detail, labels, projects = [], results = [], videoPause, actions }: CaseStudyViewProps) {
  const m = useMotion();
  const article = useRef<HTMLElement>(null);
  useSharedTitle(article);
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
  const chapters = architectureChapters(metadata.tiers ?? [], metadata.layers ?? []);
  const parts: Part[] = numberParts([
    ...(problem || caseStudy?.context || caseStudy?.role || constraints.length ? [{ id: "brief", label: l.problem }] : []),
    ...(hasArchitecture ? [{ id: "architecture", label: l.architecture }, ...chapters.map((chapter) => ({ id: chapter.id, label: chapter.label, sub: true }))] : []),
    ...(decisions.length ? [{ id: "decisions", label: l.decisions }] : []),
    ...(principles.length ? [{ id: "principles", label: l.principles }] : []),
    ...(learnings.length ? [{ id: "learnings", label: l.learnings }] : []),
  ]);
  const number = (id: string) => parts.find((part) => part.id === id)?.number;
  const facts = metadata.facts ?? [];
  const coverMedia = Boolean(metadata.media && !metadata.demo);
  const factSheet = facts.length > 0 && <dl className="cs-facts">{facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>;
  const stage = { media: l.media, walkthrough: l.walkthrough, captions: l.captions, screens: l.screens, photos: l.photos, chapters: l.chapters, walkthroughTab: l.walkthroughTab };
  const ids = parts.map((part) => part.id);
  const active = useActivePart(article, ids);
  const listed = projects.filter(hasProjectSummary);
  const next = listed.length > 1 ? listed[(listed.findIndex((item) => item.metadata.slug === metadata.slug) + 1) % listed.length] : undefined;
  const nextPayload = next ? { item: next, index: listed.indexOf(next) } : undefined;
  const links = caseStudy?.links ?? metadata.links ?? [];
  return (
    <article className="project-detail cs" ref={article}>
      <header className={cx("cs-cover", (coverMedia || facts.length > 0) && "cs-cover-media")} {...m.scene()}>
        <div>
        <p className="cs-label">{[metadata.kicker ?? metadata.category, metadata.year].filter(Boolean).join(" · ")}</p>
        <h2 className="detail-title" style={titleFit(metadata.title)}><span className="cs-title-rise">{metadata.title}</span></h2>
        {(metadata.outcome ?? metadata.description) && <p className="cs-outcome">{metadata.outcome ?? metadata.description}</p>}
        <dl className="cs-meta">
          {metadata.role && <><dt>{l.role}</dt><dd>{metadata.role}</dd></>}
          {metadata.stack.length > 0 && <><dt>{l.stack}</dt><dd>{metadata.stack.join(", ")}</dd></>}
        </dl>
        {links.length > 0 && <ul className="cs-cover-links">{links.map((link) => <li key={link.href}><a href={link.href} target="_blank" rel="noopener noreferrer">{`${link.label} ↗`}</a></li>)}</ul>}
        {coverMedia && factSheet}
        </div>
        {/* With a walkthrough, the walkthrough is the cover's visual (the media stage right below); the preview loop
            stays on the rows. Without a cover visual, the fact sheet takes the cover's second column. */}
        {coverMedia ? <Frame depth travel={32} className="cs-cover-frame"><Media media={metadata.media!} eager controls={!videoPause} pausable={videoPause} className="cs-cover-image" /></Frame> : factSheet}
      </header>
      {headline.length > 0 && <ul className="cs-results">{headline.map((result) => <li key={`${result.value}-${result.label}`} className="cs-enter" {...m.scene()}><b><CountUp value={result.value} /></b><span>{result.label}</span></li>)}</ul>}
      <MediaStage demo={metadata.demo} chapters={metadata.walkthroughChapters} screens={metadata.screens} photos={metadata.photos} labels={stage} />
      <div className={cx("cs-body", parts.length === 0 && "cs-body-single")}>
        {parts.length > 0 && <ContentsIndex parts={parts} active={active ?? ids[0]!} label={l.contents} />}
        <div className="cs-parts">
          {ids.includes("brief") && (
            <PartSection id="brief" number={number("brief")} title={l.problem}>
              <div className="cs-two">
                {problem && <div className="cs-prose cs-enter" {...m.scene()}><p className="cs-kicker">{detail.decisionLabels[0]}</p><Paragraphs section={problem} /></div>}
                <div>
                  {caseStudy?.context && <div className="cs-prose cs-enter" {...m.scene()}><p className="cs-kicker">{l.context}</p><Paragraphs section={caseStudy.context} /></div>}
                  {caseStudy?.role && <div className="cs-prose cs-enter" {...m.scene()}><p className="cs-kicker">{l.myRole}</p><Paragraphs section={caseStudy.role} /></div>}
                </div>
              </div>
              {constraints.length > 0 && <ul className="cs-constraints" aria-label={l.constraints}>{constraints.map((constraint, index) => <li key={index} className="cs-enter" {...m.scene()}>{constraint.title && <b>{constraint.title}</b>}{constraint.paragraphs.join(" ")}</li>)}</ul>}
            </PartSection>
          )}
          {hasArchitecture && <PartSection id="architecture" number={number("architecture")} title={l.architecture}><Architecture project={project} labels={l} caseStudy={caseStudy} detail={detail} chapters={chapters} active={active ?? ids[0]!} /></PartSection>}
          {decisions.length > 0 && (
            <PartSection id="decisions" number={number("decisions")} title={l.decisions}>
              {decisions.map((decision) => <Decision key={decision.id} decision={decision} labels={l} />)}
            </PartSection>
          )}
          {principles.length > 0 && (
            <PartSection id="principles" number={number("principles")} title={l.principles}>
              <ul className="cs-principles">{principles.map((principle) => <li key={principle.statement} className="cs-enter" {...m.scene()}><b>{principle.statement}</b><span>{principle.evidence}</span><small>{principle.where}</small></li>)}</ul>
            </PartSection>
          )}
          {learnings.length > 0 && (
            <PartSection id="learnings" number={number("learnings")} title={l.learnings}>
              <ul className="cs-learnings">{learnings.map((learning, index) => <li key={index} className="cs-enter" {...m.scene()}>{learning.title && <b>{learning.title}</b>}{learning.paragraphs.join(" ")}</li>)}</ul>
            </PartSection>
          )}
        </div>
      </div>
      {next && nextPayload && (
        <p className="cs-next" {...m.scene()}><span>{l.next}</span><a className="cs-next-title scroll-layer" {...m.layer({ y: "48,0,0", scale: "0.7,1,1", damping: "0.16" })} href={actions.href("onNextOpen", nextPayload)} onClick={actions.link("onNextOpen", nextPayload)}>{`${next.metadata.title} →`}</a></p>
      )}
    </article>
  );
}
