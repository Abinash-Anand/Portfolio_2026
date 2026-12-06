import type { CSSProperties } from "react";
import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { useMotion } from "../engine/motion.ts";

// A pinned, scrubbed scene (makeoverTaskList.md M1.5): a tall track with a sticky stage the height of the screen. While
// the stage is held, the scene's progress runs 0 → 1 (`--scene-progress`) and its layers follow scroll 1:1 (no
// damping). Scrolling stays native. Without the pin (reduced motion, screens under 560 px tall, or phones when
// `pinOnPhone` is false) the track collapses to its content and the layers play as an ordinary scene.

const props = z.object({
  /** Track length in screen heights (svh), desktop and tablet. 100 = no extra scroll. */
  length: z.number().int().min(100).max(600),
  /** Track length on phones (≤ 800 px wide). */
  phoneLength: z.number().int().min(100).max(400).optional(),
  /** Whether phones pin too; when false the scene is a plain section there. */
  pinOnPhone: z.boolean().default(true),
});

function PinnedScene({ length, phoneLength, pinOnPhone, children }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const style = { "--pin-length": `${length}svh`, "--pin-length-phone": `${phoneLength ?? length}svh` } as CSSProperties;
  return (
    <div className="pinned-track" data-pin-phone={pinOnPhone ? undefined : "off"} style={style} {...m.scene("pinned")}>
      <div className="pinned-stage">{children}</div>
    </div>
  );
}

export const pinnedScene = defineComponent({ props, component: PinnedScene, children: true });
