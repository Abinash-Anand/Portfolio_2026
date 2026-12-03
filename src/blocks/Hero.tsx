import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";
import { useMotion } from "../engine/motion.ts";

const props = z.object({
  anchor: text,
  person: z.object({ name: text, role: text, location: text, statement: text, summary: text, portrait: text }),
  scrollCue: z.object({ label: text, section: text }),
});

function Hero({ anchor, person, scrollCue }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <section className="hero" id={anchor} {...m.scene("visible")}>
      <div className="hero-sticky">
        <div className="hero-grid scroll-layer" {...m.layer({ y: "-45,0,85", scale: "1.025,1,0.99", opacity: "0.85,1,0.78", damping: "0.13" })} aria-hidden="true" />
        <div className="hero-copy">
          <p className="hero-eyebrow scroll-layer" {...m.layer({ y: "0,0,-18", opacity: "1,1,0.4", damping: "0.14", phase: "-0.005" })}>{person.role}</p>
          <h1 className="hero-title scroll-layer type-parallax" {...m.layer({ y: "0,0,-48", opacity: "1,1,0.3", damping: "0.15", phase: "-0.015" })}>
            {person.statement.split("\n").map((line) => <span key={line}>{line}</span>)}
          </h1>
          <p className="hero-summary scroll-layer" {...m.layer({ y: "0,0,-60", opacity: "1,1,0.25", damping: "0.2", phase: "-0.03" })}>{person.summary}</p>
        </div>
        <div className="hero-portrait-zone">
          <div className="hero-portrait">
            <span className="hero-portrait-plate hero-portrait-plate-top scroll-layer" {...m.layer({ y: "-16,0,22", opacity: "1,1,0.55", damping: "0.14" })} aria-hidden="true" />
            <span className="hero-portrait-plate hero-portrait-plate-bottom scroll-layer" {...m.layer({ y: "18,0,-14", opacity: "1,1,0.55", damping: "0.145", phase: "0.02" })} aria-hidden="true" />
            <img className="hero-portrait-image scroll-layer" {...m.layer({ y: "-30,0,38", opacity: "1,1,0.5", pointer: "8", damping: "0.16" })} src={person.portrait} alt={person.name} />
          </div>
          <div className="hero-meta scroll-layer" {...m.layer({ y: "0,0,-24", opacity: "1,1,0.4", damping: "0.18", phase: "0.015" })}>
            <span className="hero-meta-location">{person.location}</span>
            <span className="hero-meta-connector" aria-hidden="true" />
            <span className="hero-meta-name">{person.name}</span>
            <span className="hero-meta-rule" aria-hidden="true" />
            <span className="hero-meta-role">{person.role}</span>
          </div>
        </div>
        <a className="scroll-cue scroll-layer" {...m.layer({ y: "-10,0,-110", opacity: "1,1,0", damping: "0.14", phase: "0.03" })} href={`#${scrollCue.section}`}><span>{scrollCue.label}</span><span>↓</span></a>
      </div>
    </section>
  );
}

export const hero = defineComponent({ props, component: Hero });
