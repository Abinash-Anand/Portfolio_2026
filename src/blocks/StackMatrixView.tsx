import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { cx, useMotion } from "../engine/motion.ts";
import type { StackWallProps } from "./StackWall.tsx";

// The engineering stack as a 3D tactile matrix (stack_wall variant "matrix", 2026-12-16; the owner's prototype, built
// on the real content). Every tool is a keycap-like tile on a plane that tilts with the pointer and shears with scroll
// (the shared scene engine writes --pointer-u-x/-y and --scene-progress). Tools used in two or more places are raised
// as the "core" of the T-shape. Hovering or focusing a tile lifts it, presses its neighbours down, raises the tools
// used alongside it (same project or job), and draws schematic traces to them and to the inspector on the right,
// which names where the tool was used with the owner's note (or the project's summary). A click locks the inspector;
// the filter chips lift one layer and recess the rest. The tiles arrive in a wave when the section scrolls in.
// Every word comes from props (content labels and the page's `matrix` labels).

type Place = { name: string; project?: string; note?: string };
type Tile = { index: number; name: string; group: string; places: readonly Place[]; core: boolean; span: number };

const COLUMNS = 5;
const wide = () => typeof matchMedia !== "undefined" && matchMedia("(min-width: 1100px)").matches;

/** Schematic trace with 45° chamfers: out of the tile, along, into the inspector. */
function chamfered(x1: number, y1: number, x2: number, y2: number, elbow: number) {
  const dy = y2 - y1, c = Math.min(14, Math.abs(dy) * 0.4, Math.abs(x2 - elbow) * 0.5), s = dy >= 0 ? 1 : -1;
  if (Math.abs(dy) < 6) return `M ${x1} ${y1} L ${x2} ${y2}`;
  return `M ${x1} ${y1} L ${elbow - c} ${y1} L ${elbow} ${y1 + s * c} L ${elbow} ${y2 - s * c} L ${elbow + c} ${y2} L ${x2} ${y2}`;
}
/** Trace between two tiles: down, across at mid-height, down, with chamfered corners. */
function routed(x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1, dy = y2 - y1, step = Math.min(18, Math.abs(dx) * 0.3, Math.abs(dy) * 0.3), mid = y1 + dy / 2, sx = dx >= 0 ? 1 : -1, sy = dy >= 0 ? 1 : -1;
  if (Math.abs(dx) < 12 || Math.abs(dy) < 12) return `M ${x1} ${y1} L ${x2} ${y2}`;
  return `M ${x1} ${y1} L ${x1} ${mid - sy * step} L ${x1 + sx * step} ${mid} L ${x2 - sx * step} ${mid} L ${x2} ${mid + sy * step} L ${x2} ${y2}`;
}

export default function StackMatrix({ groups, label, usedInLabel, allLabel, projects = [], matrix, actions }: StackWallProps) {
  const m = useMotion();
  const l = matrix!;
  const tiles = useMemo<Tile[]>(() => {
    const flat = groups.flatMap((group) => group.items.map((item) => ({ name: item.name, group: group.label, places: (item.places ?? []) as readonly Place[] })));
    // Fill the five-column grid: the longest names take two columns until the last row is full.
    const spare = (COLUMNS - (flat.length % COLUMNS)) % COLUMNS;
    const widest = new Set([...flat].sort((a, b) => b.name.length - a.name.length).slice(0, spare).map((tile) => tile.name));
    return flat.map((tile, index) => ({ ...tile, index, core: tile.places.length >= 2, span: widest.has(tile.name) ? 2 : 1 }));
  }, [groups]);
  /** Tools used alongside a tool: in the same project or job, most shared places first (at most five). */
  const alongside = useMemo(() => new Map(tiles.map((tile) => {
    const mine = new Set(tile.places.map((place) => place.name));
    const ranked = tiles.filter((other) => other !== tile).map((other) => ({ other, shared: other.places.filter((place) => mine.has(place.name)).length })).filter(({ shared }) => shared > 0);
    ranked.sort((a, b) => b.shared - a.shared || a.other.index - b.other.index);
    return [tile.index, ranked.slice(0, 5).map(({ other }) => other.index)] as const;
  })), [tiles]);
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [waving, setWaving] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [traces, setTraces] = useState<{ main: string; ends: [number, number][]; links: { d: string; x: number; y: number }[] } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null), planeRef = useRef<HTMLDivElement>(null), inspectorRef = useRef<HTMLElement>(null);
  const focus = hovered ?? selected;
  const linked = new Set(alongside.get(focus) ?? []);
  const tile = tiles[focus];

  // Schematic traces (wide screens): from the focused tile to the inspector, and to the tools used alongside it.
  const draw = () => {
    const stage = stageRef.current, plane = planeRef.current, inspector = inspectorRef.current;
    if (!stage || !plane || !inspector || !wide()) { setTraces(null); return; }
    const box = stage.getBoundingClientRect(), at = (index: number) => plane.querySelector<HTMLElement>(`[data-tile="${index}"]`)?.getBoundingClientRect();
    const source = at(focus); if (!source) return;
    const sx = source.left - box.left + source.width / 2, sy = source.top - box.top + source.height / 2, right = source.right - box.left;
    const insp = inspector.getBoundingClientRect(), tx = insp.left - box.left, ty = insp.top - box.top + 68;
    const links = [...(alongside.get(focus) ?? [])].flatMap((index) => { const r = at(index); if (!r) return []; const x = r.left - box.left + r.width / 2, y = r.top - box.top + r.height / 2; return [{ d: routed(sx, sy, x, y), x, y }]; });
    setTraces({ main: chamfered(right, sy, tx, ty, right + Math.min(44, (tx - right) * 0.45)), ends: [[right, sy], [tx, ty]], links });
  };
  useLayoutEffect(draw, [focus, filter, tiles]);
  useEffect(() => {
    const stage = stageRef.current; if (!stage) return;
    const resize = new ResizeObserver(() => draw()); resize.observe(stage);
    // Redraw once the plane has settled after a filter or a pointer tilt.
    const plane = planeRef.current, settle = () => draw(); plane?.addEventListener("transitionend", settle);
    return () => { resize.disconnect(); plane?.removeEventListener("transitionend", settle); };
  });
  // The wave: tiles rise row by row the first time the section comes into view.
  useEffect(() => {
    const plane = planeRef.current; if (!plane || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setWaving(true); seen.disconnect(); setTimeout(() => setWaving(false), 1400); } }, { threshold: 0.2 });
    seen.observe(plane); return () => seen.disconnect();
  }, []);

  const select = (index: number) => { setSelected(index); setHovered(null); };
  const tilt = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse") return;
    const r = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--tile-ry", `${(((event.clientX - r.left) / r.width) - 0.5) * 8}deg`);
    event.currentTarget.style.setProperty("--tile-rx", `${(0.5 - (event.clientY - r.top) / r.height) * 8}deg`);
  };
  const untilt = (event: ReactPointerEvent<HTMLButtonElement>) => { event.currentTarget.style.removeProperty("--tile-rx"); event.currentTarget.style.removeProperty("--tile-ry"); };
  const categories = groups.map((group) => group.label);
  const zTag = (t: Tile) => t.index === focus ? l.zActive : linked.has(t.index) ? l.linked : filter === t.group ? l.zFilter : null;
  if (!tile) return null;
  const place = (p: Place) => { const index = p.project ? projects.findIndex((project) => project.metadata.slug === p.project) : -1; return { project: index >= 0 ? projects[index] : undefined, index }; };

  return (
    <div className={cx("mx", waving && "mx--waving")} {...m.scene()}>
      <div className="mx-filters" role="group" aria-label={label}>
        {[null, ...categories].map((category) => (
          <button key={category ?? "all"} type="button" className="mx-chip" aria-pressed={filter === category} onClick={() => setFilter(category)}>
            {category ?? allLabel}<span>{category ? tiles.filter((t) => t.group === category).length : tiles.length}</span>
          </button>
        ))}
      </div>
      <div className="mx-rule" aria-hidden="true" />
      <div className="mx-stage" ref={stageRef}>
        <div className="mx-viewport">
          <div className="mx-plane" ref={planeRef} {...m.layer({ pointer: "4.5", damping: "0.12" })}>
            {tiles.map((t) => {
              const column = t.index % COLUMNS, row = Math.floor(t.index / COLUMNS), z = zTag(t);
              const state = t.index === focus ? "active" : linked.has(t.index) ? "connected" : hovered !== null && Math.abs(t.index - focus) === 1 ? "neighbor" : hovered !== null && !filter ? "dimmed" : undefined;
              return (
                <button key={t.name} type="button" data-tile={t.index} data-tier={t.core ? "core" : "breadth"} data-span={t.span} data-state={state}
                  data-filter={filter ? (t.group === filter ? "up" : "down") : undefined} aria-pressed={t.index === selected}
                  className="mx-tile" style={{ "--row": row, "--col": column } as CSSProperties}
                  onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(t.index); }} onPointerLeave={(event) => { setHovered(null); untilt(event); }} onPointerMove={(event) => { if (event.pointerType === "mouse" && hovered !== t.index) setHovered(t.index); tilt(event); }}
                  onFocus={() => setHovered(t.index)} onBlur={() => setHovered(null)} onClick={() => select(t.index)}>
                  <span className="mx-tile-top"><span className="mx-idx">{String(t.index + 1).padStart(2, "0")}</span>{t.core && <i className="mx-dot" aria-hidden="true" />}</span>
                  <span className="mx-name">{t.name}</span>
                  {/* Where it was used, for screen readers (sighted visitors get it in the inspector). */}
                  <span className="visually-hidden">{t.places.map((p) => p.name).join(" · ")}</span>
                  <span className="mx-tile-foot"><span className="mx-cat">{t.group}</span><span className="mx-z" aria-hidden="true">{z ?? (t.core ? l.zCore : l.zBase)}</span></span>
                </button>
              );
            })}
          </div>
        </div>
        {traces && (
          <svg className="mx-traces" aria-hidden="true">
            {traces.links.map((link) => <path key={link.d} d={link.d} className="mx-link" />)}
            <path d={traces.main} className="mx-main" /><path d={traces.main} className="mx-pulse" />
            {traces.links.map((link) => <circle key={`${link.x}-${link.y}`} cx={link.x} cy={link.y} r="2.8" className="mx-node" />)}
            <circle cx={traces.ends[0][0]} cy={traces.ends[0][1]} r="3.5" className="mx-node" /><circle cx={traces.ends[1][0]} cy={traces.ends[1][1]} r="4" className="mx-node mx-node--accent" />
          </svg>
        )}
        {/* Phones: a compact sheet stuck to the bottom of the screen while the section is in view; Details expands it. */}
        <aside className="mx-side" ref={inspectorRef} data-expanded={expanded}>
          <div className="mx-inspector" aria-live="polite">
            <div className="mx-insp-head"><span>{usedInLabel}</span><span className="mx-badge" data-tier={tile.core ? "core" : "breadth"}>{tile.core ? l.core : l.breadth}</span></div>
            <div className="mx-insp-title"><h3>{tile.name}</h3><span>{String(tile.index + 1).padStart(2, "0")}</span></div>
            <p className="mx-insp-sub">{`${tile.group} · ${tile.core ? l.coreDepth : l.baseDepth}`}</p>
            <p className="mx-insp-summary">{tile.places.map((p) => p.name).join(" · ")}</p>
            <button type="button" className="mx-insp-toggle" aria-expanded={expanded} onClick={() => setExpanded((open) => !open)}>{expanded ? l.less : l.more}</button>
            {linked.size > 0 && (
              <div className="mx-insp-block">
                <p className="mx-insp-label">{l.dependencies}</p>
                <div className="mx-links">{[...linked].map((index) => <button key={index} type="button" onClick={() => select(index)}>{tiles[index]!.name}</button>)}</div>
              </div>
            )}
            <div className="mx-insp-block mx-insp-systems">
              <p className="mx-insp-label">{l.systems}</p>
              {tile.places.map((p) => {
                const { project, index } = place(p), payload = project ? { item: project, index } : undefined, href = payload && actions.href("onProjectOpen", payload);
                const detail = p.note ?? project?.metadata.description;
                const body = <><span className="mx-sys-name">{p.name}<i aria-hidden="true">↗</i></span>{project?.metadata.category && <span className="mx-sys-tag">{project.metadata.category}</span>}{detail && <span className="mx-sys-detail">{detail}</span>}</>;
                return <div key={p.name} className="mx-sys">{href ? <a href={href} onClick={actions.link("onProjectOpen", payload)}>{body}</a> : <span className="mx-sys-plain">{body}</span>}</div>;
              })}
            </div>
            <div className="mx-insp-status"><span>{hovered !== null ? l.live : l.locked}</span><button type="button" onClick={() => { setSelected(0); setHovered(null); setFilter(null); }}>{l.reset}</button></div>
          </div>
          <div className="mx-legend"><span><i data-tier="core" />{l.legendCore}</span><span><i data-tier="breadth" />{l.legendBreadth}</span></div>
        </aside>
      </div>
    </div>
  );
}
