import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { optionalText, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

// A page's <h1>: section-header typography at page scale. tabIndex -1 so the shell can move focus here on route change.
const props = z.object({ eyebrow: text, title: text, intro: optionalText });

function PageHeader({ eyebrow, title, intro, children }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <header className={cx("section-header page-header", m.reveal)} {...m.scene()}>
      <div className="section-kicker reveal-label scroll-layer" {...m.layer({ y: "24,0,-20", damping: "0.14" })}><span>{eyebrow}</span></div>
      <div className="page-header-body">
        <h1 className="reveal-heading scroll-layer" {...m.layer({ y: "0,0,-56", damping: "0.16", phase: "-0.015" })} tabIndex={-1} data-page-heading="">{title}</h1>
        {intro && <p className="section-note page-header-intro reveal-meta"><span className="scroll-fill">{intro}</span></p>}
        {children}
      </div>
    </header>
  );
}

export const pageHeader = defineComponent({ props, component: PageHeader, children: true });
