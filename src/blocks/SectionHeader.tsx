import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { optionalText, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

const props = z.object({ index: optionalText, eyebrow: text, title: text, note: optionalText });

function SectionHeader({ index, eyebrow, title, note }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <header className={cx("section-header", m.reveal)} {...m.scene()}>
      <div className="section-kicker reveal-label scroll-layer" {...m.layer({ y: "10,0,-8", opacity: "0.4,1,0.45", damping: "0.14", phase: "-0.005" })}>{index && <span>{index}</span>}<span>{eyebrow}</span></div>
      <h2 className="reveal-heading scroll-layer type-parallax" {...m.layer({ y: "18,0,-14", opacity: "0.3,1,0.4", damping: "0.16", phase: "-0.015" })}>{title}</h2>
      {note && <p className="section-note reveal-meta scroll-layer" {...m.layer({ y: "12,0,-16", opacity: "0.35,1,0.4", damping: "0.2", phase: "-0.025" })}>{note}</p>}
    </header>
  );
}

export const sectionHeader = defineComponent({ props, component: SectionHeader });
