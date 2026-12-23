import { z } from "zod";
import type { Capability } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, optionalText, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

// Capability rows (B09, makeoverTaskList.md M2.8); activating one reports `onItemClick` with the service (the pop-up).
// The title rises from a mask as the row arrives. Hovering a row, or focusing it from the keyboard, opens it beneath:
// the capability's one line and "Discuss a project" (when the page passes the email and the label), and the arrow turns.
// The selected row stays inverted through `data-selected`, never through its className (see stack-bricks.test.mjs).

const props = z.object({
  services: entities<Capability>(),
  cursorLabel: text,
  selectedId: z.string().nullish(),
  /** "Discuss a project" in an opened row, with the address it writes to. Both optional (pages stored before M2.8). */
  discussLabel: optionalText,
  email: optionalText,
});

function ServicesList({ services, cursorLabel, selectedId, discussLabel, email, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <ul className="service-list">
      {services.map((service, index) => (
        <li key={service.id} className="service-item">
          <button className={cx("service-row", m.reveal)} data-selected={selectedId === service.id ? "" : undefined} {...m.scene()} onClick={() => actions.emit("onItemClick", { item: service, index })} data-cursor={cursorLabel} aria-describedby={`service-line-${service.id}`}>
            <span className="scroll-layer" {...m.layer({ x: "12,0,0" })}>0{index + 1}</span>
            <strong className="reveal-heading scroll-layer" {...m.layer({ x: index % 2 ? "36,0,-18" : "-36,0,18", y: "16,0,-12", phase: "-0.015", phone: "0.5" })}>{service.title}</strong>
            {/* The one line, readable without hovering on desktop (Pass 2, 2026-12-07); screen readers get it once, from
                aria-describedby. */}
            <em className="service-row-line" aria-hidden="true">{service.description}</em>
            <i className="scroll-layer" {...m.layer({ x: "20,0,-14", y: "8,0,-10" })} aria-hidden="true">↗</i>
          </button>
          <div className="service-open">
            <div className="service-open-inner">
              <p className="service-line" id={`service-line-${service.id}`}>{service.description}</p>
              {discussLabel && email && <a className="service-discuss" href={`mailto:${email}`} onClick={() => actions.emit("onEmailClick")}>{discussLabel} <span aria-hidden="true">↘</span></a>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export const servicesList = defineComponent({ props, component: ServicesList, triggers: ["onItemClick", "onEmailClick"] });
