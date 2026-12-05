import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { cx, useMotion } from "../engine/motion.ts";

// A page section: anchor id, the editorial section variant (spacing, rules, background) and its children.
const props = z.object({ anchor: z.string().regex(/^[a-z][a-z0-9-]*$/) });

function Section({ anchor, style, children }: BlockProps<z.infer<typeof props>>) {
  const motion = useMotion();
  return (
    <section className={cx(style?.variant, "page-section")} id={anchor} {...motion.scene()}>
      {children}
    </section>
  );
}

export const section = defineComponent({ props, component: Section, variants: ["projects", "experience", "stack", "about", "services", "engineering", "events", "results"], children: true });
