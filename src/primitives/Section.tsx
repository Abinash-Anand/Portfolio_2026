import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { cx, useMotion } from "../engine/motion.ts";

// A page section: anchor id, the editorial section variant (spacing, rules, background) and its children. `enter: "rise"`
// slides it up over the section before it, which holds its last screen (src/engine/motion.ts).
const props = z.object({ anchor: z.string().regex(/^[a-z][a-z0-9-]*$/), enter: z.enum(["rise"]).optional() });

function Section({ anchor, enter, style, children }: BlockProps<z.infer<typeof props>>) {
  const motion = useMotion();
  return (
    <section className={cx(style?.variant, "page-section")} id={anchor} data-enter={enter} {...motion.scene()}>
      {children}
    </section>
  );
}

export const section = defineComponent({ props, component: Section, variants: ["projects", "experience", "stack", "about", "services", "engineering", "events", "results"], children: true });
