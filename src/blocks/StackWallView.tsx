import { useState, type CSSProperties } from "react";
import { cx, useMotion } from "../engine/motion.ts";
import { layoutStackTiles, stackTileMotion, type StackTile } from "../stackLayout.ts";
import type { StackWallProps } from "./StackWall.tsx";

// The engineering stack as a brick wall (widths from the data, see stackLayout.ts), B06 / makeoverTaskList.md M2.5.
// Tiles assemble with scroll, each category at its own depth (0.8×, 1×, 1.2×). Filter chips keep one category in
// front: the rest drop to 30 % and step back. Hovering, focusing or tapping a tile lights up the "used in" card beside
// the wall with the projects behind it (title and category, linked when the page wires `onProjectOpen`).

const depths = ["0.8", "1", "1.2"] as const;

export default function StackWall({ groups, label, usedInLabel, allLabel, projects = [], actions }: StackWallProps) {
  const m = useMotion();
  const tiles = layoutStackTiles(groups);
  const categories = groups.map((group) => group.label);
  const [active, setActive] = useState<StackTile | null>(null);
  const [pinned, setPinned] = useState<StackTile | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const shown = active ?? pinned ?? tiles[0] ?? null;
  const uses = shown ? shown.usedIn.split(/\s*·\s*/).filter(Boolean) : [];
  return (
    <div className={cx("stack-wall", allLabel && "stack-wall--filters")}>
      {allLabel && (
        <div className="stack-filters" role="group" aria-label={label}>
          {[null, ...categories].map((category) => (
            <button key={category ?? "all"} type="button" className="stack-chip" aria-pressed={filter === category} onClick={() => setFilter(category)}>
              {category ?? allLabel} <span>· {category ? tiles.filter((tile) => tile.category === category).length : tiles.length}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="stack-field" aria-label={label} data-filter={filter ?? undefined}>
        {tiles.map((tile) => {
          const motion = stackTileMotion(tile);
          const emphasis = filter ? (tile.category === filter ? "category" : "filtered") : !active ? undefined : tile.index === active.index ? "self" : tile.category === active.category ? "category" : "muted";
          const depth = depths[Math.max(0, categories.indexOf(tile.category)) % depths.length];
          return (
            <li key={tile.index} className={cx("stack-tile", m.reveal)} {...m.scene()} data-category={tile.category} data-emphasis={emphasis} style={{ "--span-lg": tile.spans.lg, "--span-md": tile.spans.md, "--span-sm": tile.spans.sm, "--tile-col": tile.column } as CSSProperties}>
              <button
                type="button"
                className="bracketed"
                aria-pressed={pinned?.index === tile.index}
                onMouseEnter={() => setActive(tile)}
                onFocus={() => setActive(tile)}
                onMouseLeave={() => setActive(null)}
                onBlur={() => setActive(null)}
                onClick={() => setPinned((current) => (current?.index === tile.index ? null : tile))}
              >
                <span className="stack-tile-motion scroll-layer" {...m.layer({ x: motion.x, y: motion.y, opacity: motion.opacity, damping: "0.14", strength: depth })}>
                  <small className="stack-tile-index">{String(tile.index + 1).padStart(2, "0")}</small>
                  <span className="stack-tile-name">{tile.name}</span>
                  <span className="stack-tile-foot"><small className="stack-tile-category">{tile.category}</small><small className="stack-tile-ref">{usedInLabel}<br /><b>{tile.usedIn}</b></small></span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {shown && projects.length > 0 && (
        <aside className="stack-used" aria-live="polite">
          <p className="stack-used-label">{usedInLabel}</p>
          <p className="stack-used-name">{shown.name}</p>
          <ul className="stack-used-list">
            {uses.map((use) => {
              const index = projects.findIndex((project) => project.metadata.title === use);
              const project = projects[index];
              const payload = project ? { item: project, index } : undefined;
              const href = payload && actions.href("onProjectOpen", payload);
              const body = <><b>{use}</b>{project?.metadata.category && <span>{project.metadata.category}</span>}</>;
              return <li key={use}>{href ? <a href={href} onClick={actions.link("onProjectOpen", payload)}>{body}<i aria-hidden="true">↗</i></a> : <span className="stack-used-plain">{body}</span>}</li>;
            })}
          </ul>
        </aside>
      )}
    </div>
  );
}
