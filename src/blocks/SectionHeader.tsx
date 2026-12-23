import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { optionalText, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

const props = z.object({ index: optionalText, eyebrow: text, title: text, note: optionalText });

// Three depth planes (depth pass, 2026-12-23): the kicker sits furthest back (least travel), the heading in front (most),
// the note between. The heading/note difference stays under their gap, so lines never touch at entry or exit.
function SectionHeader({ index, eyebrow, title, note }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <header className={cx("section-header", m.reveal)} {...m.scene()}>
      <div className="section-kicker reveal-label scroll-layer" {...m.layer({ y: "26,0,-22", damping: "0.14", phase: "-0.005" })}>{index && <span>{index}</span>}<span>{eyebrow}</span></div>
      <h2 className="reveal-heading scroll-layer type-parallax" {...m.layer({ y: "56,0,-48", damping: "0.16", phase: "-0.015" })}>{title}</h2>
      {note && <p className="section-note reveal-meta scroll-layer" {...m.layer({ y: "42,0,-38", damping: "0.2", phase: "-0.025" })}><span className="scroll-fill">{note}</span></p>}
    </header>
  );
}

export const sectionHeader = defineComponent({ props, component: SectionHeader });
