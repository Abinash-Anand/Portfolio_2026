import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { optionalText, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { DecodeText } from "../primitives/DecodeText.tsx";

// `decode` (2026-12-24): the title resolves out of random glyphs once as it comes into view (the curved strip's family).
const props = z.object({ index: optionalText, eyebrow: text, title: text, note: optionalText, decode: z.boolean().optional() });

// Three depth planes (depth pass, 2026-12-23): the kicker sits furthest back (least travel), the heading in front (most),
// the note between. The heading/note difference stays under their gap, so lines never touch at entry or exit.
function SectionHeader({ index, eyebrow, title, note, decode }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <header className={cx("section-header", m.reveal)} {...m.scene()}>
      <div className="section-kicker reveal-label scroll-layer" {...m.layer({ y: "26,0,-22", damping: "0.14", phase: "-0.005" })}>{index && <span>{index}</span>}<span>{eyebrow}</span></div>
      <h2 className="reveal-heading scroll-layer type-parallax" {...m.layer({ y: "56,0,-48", damping: "0.16", phase: "-0.015" })}>{decode ? <DecodeText text={title} /> : title}</h2>
      {note && <p className="section-note reveal-meta scroll-layer" {...m.layer({ y: "42,0,-38", damping: "0.2", phase: "-0.025" })}><span className="scroll-fill">{note}</span></p>}
    </header>
  );
}

export const sectionHeader = defineComponent({ props, component: SectionHeader });
