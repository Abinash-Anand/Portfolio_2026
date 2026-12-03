import { useState, type CSSProperties } from "react";
import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { layoutStackTiles, stackTileMotion } from "../stackLayout.ts";

// The engineering stack as a brick wall (widths from the data, see stackLayout.ts). Hovering or focusing a tile
// emphasises its category and mutes the rest.

const props = z.object({
  groups: entities<Portfolio["technologies"][number]>(),
  label: text,
  usedInLabel: text,
});

function StackWall({ groups, label, usedInLabel }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const tiles = layoutStackTiles(groups);
  const [active, setActive] = useState<{ index: number; category: string } | null>(null);
  return (
    <ul className="stack-field" aria-label={label}>
      {tiles.map((tile) => {
        const motion = stackTileMotion(tile);
        const emphasis = !active ? undefined : tile.index === active.index ? "self" : tile.category === active.category ? "category" : "muted";
        return (
          <li key={tile.index} className={cx("stack-tile", m.reveal)} {...m.scene()} data-category={tile.category} data-emphasis={emphasis} style={{ "--span-lg": tile.spans.lg, "--span-md": tile.spans.md, "--span-sm": tile.spans.sm, "--tile-col": tile.column } as CSSProperties}>
            <button
              type="button"
              onMouseEnter={() => setActive({ index: tile.index, category: tile.category })}
              onFocus={() => setActive({ index: tile.index, category: tile.category })}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
            >
              <span className="stack-tile-motion scroll-layer" {...m.layer({ x: motion.x, y: motion.y, opacity: motion.opacity, damping: "0.14" })}>
                <small className="stack-tile-index">{String(tile.index + 1).padStart(2, "0")}</small>
                <span className="stack-tile-name">{tile.name}</span>
                <span className="stack-tile-foot"><small className="stack-tile-category">{tile.category}</small><small className="stack-tile-ref">{usedInLabel}<br /><b>{tile.usedIn}</b></small></span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export const stackWall = defineComponent({ props, component: StackWall });
