import { Fragment, useRef, useState, type KeyboardEvent } from "react";
import type { CaseStudyNode, CaseStudyVisual } from "../app/domain/caseStudy.ts";
import { cx } from "../engine/motion.ts";
import { Tabs } from "../primitives/Tabs.tsx";

// Architecture diagrams drawn by the site itself (case-study diagrams, 2026-12-25), from the boxes and arrows stored in
// the case study, in the site's own monochrome style:
// - a graph (system, request flow, deployment …): boxes on rows by `tier`, boxes sharing a `group` inside one labelled
//   box, the arrows' labels between rows. Selecting a box (click, focus, arrow keys) lights it and the boxes it talks
//   to, and names those links in words beside it, so every arrow is also readable as text;
// - a sequence: numbered messages between participants, each drawn as a bar from sender to receiver.
// Each has a Diagram / As text switch: the text version is the same content as plain lists, for screen readers and
// small screens. Nothing here is authored copy: labels come from the content.

export type DiagramLabels = { readonly diagram: string; readonly asText: string; readonly talksTo: string; readonly calledBy: string; readonly diagramHint: string; readonly selected: string };
type Graph = Extract<CaseStudyVisual, { nodes: readonly CaseStudyNode[] }>;
type Sequence = Extract<CaseStudyVisual, { kind: "sequence-flow" }>;
export type DiagramVisual = Graph | Sequence;

const graphKinds = ["architecture-diagram", "request-flow", "data-flow", "component-map", "deployment-topology"];
export const isDiagram = (visual: CaseStudyVisual): visual is DiagramVisual => graphKinds.includes(visual.kind) || visual.kind === "sequence-flow";

/** Rows of boxes: by `tier` (1 = top), boxes without one on the last row; without any tier, one row in order. */
export function diagramRows(nodes: readonly CaseStudyNode[]): CaseStudyNode[][] {
  if (!nodes.some((node) => node.tier)) return [[...nodes]];
  const tiers = [...new Set(nodes.map((node) => node.tier ?? Infinity))].sort((a, b) => a - b);
  return tiers.map((tier) => nodes.filter((node) => (node.tier ?? Infinity) === tier));
}

/** A row's boxes, those sharing a group kept together at the first one's place. */
export function groupRuns(row: readonly CaseStudyNode[]): { group?: string; nodes: CaseStudyNode[] }[] {
  const runs: { group?: string; nodes: CaseStudyNode[] }[] = [];
  for (const node of row) {
    const run = node.group ? runs.find((item) => item.group === node.group) : undefined;
    if (run) run.nodes.push(node); else runs.push({ group: node.group, nodes: [node] });
  }
  return runs;
}

function ViewSwitch({ text, onChange, labels }: { text: boolean; onChange: (text: boolean) => void; labels: DiagramLabels }) {
  return (
    <div className="dg-switch">
      <button type="button" aria-pressed={!text} onClick={() => onChange(false)}>{labels.diagram}</button>
      <button type="button" aria-pressed={text} onClick={() => onChange(true)}>{labels.asText}</button>
    </div>
  );
}

export function GraphDiagram({ visual, labels }: { visual: Graph; labels: DiagramLabels }) {
  const [active, setActive] = useState<string | null>(null);
  const [text, setText] = useState(false);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const rows = diagramRows(visual.nodes);
  const byId = new Map(visual.nodes.map((node) => [node.id, node]));
  const outgoing = (id: string) => visual.connections.filter((edge) => edge.from === id);
  const incoming = (id: string) => visual.connections.filter((edge) => edge.to === id);
  const linked = new Set(active ? [...outgoing(active).map((edge) => edge.to), ...incoming(active).map((edge) => edge.from)] : []);
  const current = active ? byId.get(active) : undefined;
  const name = (id: string) => byId.get(id)?.label ?? id;
  const links = (id: string) => ({
    to: outgoing(id).map((edge) => (edge.label ? `${name(edge.to)} (${edge.label})` : name(edge.to))),
    from: incoming(id).map((edge) => (edge.label ? `${name(edge.from)} (${edge.label})` : name(edge.from))),
  });
  const move = (event: KeyboardEvent<HTMLButtonElement>, row: number, column: number) => {
    const target = { ArrowLeft: [row, column - 1], ArrowRight: [row, column + 1], ArrowUp: [row - 1, column], ArrowDown: [row + 1, column] }[event.key];
    if (event.key === "Escape") { setActive(null); return; }
    if (!target) return;
    const [r, c] = target as [number, number];
    const line = rows[r];
    if (!line) return;
    event.preventDefault();
    const node = line[Math.max(0, Math.min(c, line.length - 1))]!;
    buttons.current.get(node.id)?.focus();
  };
  // Labels of the arrows between two neighbouring rows, once each.
  const between = (upper: readonly CaseStudyNode[], lower: readonly CaseStudyNode[]) => {
    const up = new Set(upper.map((node) => node.id));
    const down = new Set(lower.map((node) => node.id));
    const edges = visual.connections.filter((edge) => (up.has(edge.from) && down.has(edge.to)) || (down.has(edge.from) && up.has(edge.to)));
    return { any: edges.length > 0, labels: [...new Set(edges.flatMap((edge) => (edge.label ? [edge.label] : [])))] };
  };
  const mine = links(active ?? "");
  return (
    <div className="cs-diagram">
      <div className="dg-head">
        <p className="cs-visual-caption">{visual.description}</p>
        <ViewSwitch text={text} onChange={setText} labels={labels} />
      </div>
      {text ? (
        <ol className="dg-text">
          {visual.nodes.map((node) => {
            const { to } = links(node.id);
            return <li key={node.id}><b>{node.label}</b>{node.responsibility && ` · ${node.responsibility}`}{to.length > 0 && <span>{`${labels.talksTo}: ${to.join(", ")}`}</span>}</li>;
          })}
        </ol>
      ) : (
        <div className="dg-body">
          <div className={cx("dg-rows", active && "has-active")}>
            {rows.map((row, r) => {
              let column = -1;
              const link = r > 0 ? between(rows[r - 1]!, row) : undefined;
              return (
                <Fragment key={r}>
                  {link?.any && <p className="dg-link" aria-hidden="true"><span>↓</span>{link.labels.join(" · ")}</p>}
                  <div className="dg-row">
                    {groupRuns(row).map((run) => {
                      const boxes = run.nodes.map((node) => {
                        column += 1;
                        const c = column;
                        return (
                          <button key={node.id} type="button" ref={(element) => { if (element) buttons.current.set(node.id, element); else buttons.current.delete(node.id); }}
                            className={cx("dg-node", node.id === active && "is-active", linked.has(node.id) && "is-linked")} aria-pressed={node.id === active}
                            onClick={() => setActive(node.id)} onFocus={() => setActive(node.id)} onKeyDown={(event) => move(event, r, c)}>
                            {node.label}
                          </button>
                        );
                      });
                      return run.group
                        ? <div key={`group-${run.group}`} className="dg-group" role="group" aria-label={run.group}><span className="dg-group-name" aria-hidden="true">{run.group}</span><div className="dg-group-boxes">{boxes}</div></div>
                        : <Fragment key={run.nodes[0]!.id}>{boxes}</Fragment>;
                    })}
                  </div>
                </Fragment>
              );
            })}
          </div>
          <div className="dg-detail" aria-live="polite">
            {current ? (
              <>
                <p className="cs-kicker">{labels.selected}</p>
                <h4>{current.label}</h4>
                {current.responsibility && <p>{current.responsibility}</p>}
                {mine.to.length > 0 && <p><span className="dg-detail-key">{labels.talksTo}</span>{mine.to.join(", ")}</p>}
                {mine.from.length > 0 && <p><span className="dg-detail-key">{labels.calledBy}</span>{mine.from.join(", ")}</p>}
              </>
            ) : <p className="dg-hint">{labels.diagramHint}</p>}
          </div>
        </div>
      )}
      {visual.caption && <p className="dg-caption">{visual.caption}</p>}
    </div>
  );
}

export function SequenceDiagram({ visual, labels }: { visual: Sequence; labels: DiagramLabels }) {
  const [active, setActive] = useState<number | null>(null);
  const [text, setText] = useState(false);
  const steps = useRef<(HTMLButtonElement | null)[]>([]);
  const index = new Map(visual.participants.map((participant, position) => [participant.id, position]));
  const name = (id: string) => visual.participants.find((participant) => participant.id === id)?.label ?? id;
  const columns = { "--dg-columns": visual.participants.length } as React.CSSProperties;
  const move = (event: KeyboardEvent<HTMLButtonElement>, position: number) => {
    const to = { ArrowDown: position + 1, ArrowUp: position - 1, Home: 0, End: visual.steps.length - 1 }[event.key];
    if (to === undefined || !visual.steps[to]) return;
    event.preventDefault();
    steps.current[to]?.focus();
  };
  const step = active === null ? undefined : visual.steps[active];
  return (
    <div className="cs-sequence">
      <div className="dg-head">
        <p className="cs-visual-caption">{visual.description}</p>
        <ViewSwitch text={text} onChange={setText} labels={labels} />
      </div>
      {text ? (
        <ol className="dg-text">
          {visual.steps.map((item, position) => <li key={position}><b>{`${name(item.from)} → ${name(item.to)}`}</b>{` · ${item.message}`}{item.note && <span>{item.note}</span>}</li>)}
        </ol>
      ) : (
        <div className="dg-body">
          <div className="sq" style={columns}>
            <div className="sq-names" aria-hidden="true">{visual.participants.map((participant) => <span key={participant.id}>{participant.label}</span>)}</div>
            <ol className="sq-steps">
              {visual.steps.map((item, position) => {
                const from = index.get(item.from) ?? 0;
                const to = index.get(item.to) ?? 0;
                const bar = { gridColumn: `${Math.min(from, to) + 1} / ${Math.max(from, to) + 2}` };
                return (
                  <li key={position}>
                    <button type="button" ref={(element) => { steps.current[position] = element; }} className={cx("sq-step", position === active && "is-active")} aria-pressed={position === active}
                      onClick={() => setActive(position)} onFocus={() => setActive(position)} onKeyDown={(event) => move(event, position)}>
                      <span className="sq-number" aria-hidden="true">{position + 1}</span>
                      {/* Phones: the bars are full width, so the route is written above each one. */}
                      <span className="sq-route" aria-hidden="true">{`${name(item.from)} → ${name(item.to)}`}</span>
                      <span className="sq-track" aria-hidden="true">
                        <span className={cx("sq-bar", to < from && "is-back", to === from && "is-self")} style={bar}><span>{item.message}</span></span>
                      </span>
                      <span className="visually-hidden">{`${position + 1}. ${name(item.from)} → ${name(item.to)}: ${item.message}`}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="dg-detail" aria-live="polite">
            {step ? (
              <>
                <p className="cs-kicker">{labels.selected}</p>
                <h4>{`${name(step.from)} → ${name(step.to)}`}</h4>
                <p>{step.message}</p>
                {step.note && <p>{step.note}</p>}
              </>
            ) : <p className="dg-hint">{labels.diagramHint}</p>}
          </div>
        </div>
      )}
      {visual.caption && <p className="dg-caption">{visual.caption}</p>}
    </div>
  );
}

/** The architecture part's diagrams, one tab each (named by `title`, else caption, else description). */
export function DiagramTabs({ visuals, labels, label }: { visuals: readonly DiagramVisual[]; labels: DiagramLabels; label: string }) {
  return (
    <Tabs className="dg-tabs" label={label} items={visuals.map((visual) => ({
      id: visual.id,
      label: visual.title ?? visual.caption ?? visual.description,
      render: () => (visual.kind === "sequence-flow" ? <SequenceDiagram key={visual.id} visual={visual} labels={labels} /> : <GraphDiagram key={visual.id} visual={visual as Graph} labels={labels} />),
    }))} />
  );
}
