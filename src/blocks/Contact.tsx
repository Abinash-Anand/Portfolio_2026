import { Fragment } from "react";
import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entity, text } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";

const props = z.object({ anchor: text, contact: entity<Portfolio["contact"]>() });

function Contact({ anchor, contact, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  return (
    <section className="contact" id={anchor} {...m.scene()}>
      <div className={cx("contact-sticky", m.reveal)}>
        <div className="contact-grid scroll-layer" {...m.layer({ y: "-80,0,90", scale: "1.04,1,0.98", opacity: "0.45,0.9,0.5", damping: "0.13", phone: "0.6" })} aria-hidden="true" />
        <div className="contact-meta reveal-label scroll-layer" {...m.layer({ y: "12,0,-28", opacity: "0.4,1,0.5", damping: "0.19" })}><span>{contact.availability}</span><span>{contact.location}</span></div>
        <h2 className="reveal-heading scroll-layer type-parallax" {...m.layer({ y: "28,0,-24", opacity: "0.3,1,0.4", damping: "0.16", phase: "-0.02" })}>{contact.headingLines.map((line, index) => <Fragment key={index}>{line}{index < contact.headingLines.length - 1 && <br />}</Fragment>)}</h2>
        <div className={contact.calendly ? "contact-actions contact-actions-paired" : "contact-actions"}>
          <a className="contact-action magnetic scroll-layer" {...m.layer({ y: "16,0,-26", opacity: "0.35,1,0.4", damping: "0.2", phase: "-0.03" })} href={`mailto:${contact.email}`} onClick={() => actions.emit("onEmailClick")} data-cursor={contact.cursor}>{`${contact.email} `}<span aria-hidden="true">↗</span></a>
          {contact.calendly && contact.booking && <a className="contact-action contact-booking magnetic scroll-layer" {...m.layer({ y: "16,0,-26", opacity: "0.35,1,0.4", damping: "0.2", phase: "-0.03" })} href={contact.calendly} target="_blank" rel="noopener noreferrer" aria-label={contact.booking.accessibleLabel} onClick={() => actions.emit("onBookingClick")} data-cursor={contact.cursor}><div>{contact.booking.label}<small>{contact.booking.detail}</small></div><span aria-hidden="true">↗</span></a>}
        </div>
        <div className="social-links reveal-meta scroll-layer" {...m.layer({ y: "14,0,-28", opacity: "0.4,1,0.5", damping: "0.2", phase: "-0.04" })}>{contact.socials.map((link) => <a key={link.href} href={link.href} onClick={() => actions.emit("onSocialClick", { item: link })}>{`${link.label} ↗`}</a>)}</div>
      </div>
    </section>
  );
}

export const contact = defineComponent({ props, component: Contact, triggers: ["onEmailClick", "onBookingClick", "onSocialClick"] });
