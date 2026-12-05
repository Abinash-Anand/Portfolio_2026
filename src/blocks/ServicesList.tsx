import { z } from "zod";
import type { Capability } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

// Capability rows; activating one reports `onItemClick` with the service. The selected row stays inverted through
// `data-selected`, never through its className (see the regression test in stack-bricks.test.mjs).

const props = z.object({
  services: entities<Capability>(),
  cursorLabel: text,
  selectedId: z.string().nullish(),
});

function ServicesList({ services, cursorLabel, selectedId, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <div className="service-list">
      {services.map((service, index) => <button className={cx("service-row", m.reveal)} data-selected={selectedId === service.id ? "" : undefined} {...m.scene()} key={service.id} onClick={() => actions.emit("onItemClick", { item: service, index })} data-cursor={cursorLabel}><span className="scroll-layer" {...m.layer({ x: "-6,0,3", opacity: "0.45,1,0.5" })}>0{index + 1}</span><strong className="scroll-layer" {...m.layer({ y: "10,0,-8", opacity: "0.3,1,0.4", phase: "-0.015" })}>{service.title}</strong><i className="scroll-layer" {...m.layer({ x: "8,0,-6", y: "4,0,-6" })}>↗</i></button>)}
    </div>
  );
}

export const servicesList = defineComponent({ props, component: ServicesList, triggers: ["onItemClick"] });
