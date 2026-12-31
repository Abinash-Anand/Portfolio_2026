import { Fragment, type CSSProperties } from "react";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import { cx, useMotion } from "../engine/motion.ts";
import type { ContactProps } from "./Contact.tsx";
import { assetHref } from "../engine/assets.ts";

// Contact finale (B09, makeoverTaskList.md M2.9): the background darkens as the section arrives (scrubbed by its scene
// progress in CSS); the headline rises word by word from masks and settles from 0.96; the grid drifts at 0.6×; the email
// and booking buttons lean toward a fine pointer (at most 8 px, the engine's magnetic targets).
export default function Contact({ anchor, enter, contact, resume, actions }: ContactProps) {
  let word = 0;
  const m = useMotion();
  return (
    <section className="contact" id={anchor} data-enter={enter} {...m.scene()}>
      <div className={cx("contact-sticky", m.reveal)}>
        <div className="contact-grid scroll-layer" {...m.layer({ y: "-140,0,120", scale: "1.08,1,0.96", opacity: "0.45,0.9,0.5", damping: "0.13", phone: "0.6", strength: "0.8" })} aria-hidden="true" />
        <div className="contact-meta reveal-label scroll-layer" {...m.layer({ y: "24,0,-40", damping: "0.19" })}><span>{contact.availability}</span><span>{contact.location}</span></div>
        <h2 className="contact-title scroll-layer type-parallax" {...m.layer({ y: "60,0,-44", scale: "0.92,1,1", damping: "0.16", phase: "-0.02" })}>{contact.headingLines.map((line, index) => <Fragment key={index}>{line.split(/(\s+)/).map((part, at) => (/^\s+$/.test(part) ? part : <span key={at} className="contact-word"><span style={{ "--i": word++ } as CSSProperties}>{part}</span></span>))}{index < contact.headingLines.length - 1 && <br />}</Fragment>)}</h2>
        <div className={contact.calendly ? "contact-actions contact-actions-paired" : "contact-actions"}>
          <a className="contact-action magnetic scroll-layer" {...m.layer({ y: "40,0,-36", damping: "0.2", phase: "-0.03" })} href={`mailto:${contact.email}`} onClick={() => actions.emit("onEmailClick")} data-cursor={contact.cursor}>{`${contact.email} `}<span aria-hidden="true">↗</span></a>
          {contact.calendly && contact.booking && <a className="contact-action contact-booking magnetic scroll-layer" {...m.layer({ y: "40,0,-36", damping: "0.2", phase: "-0.03" })} href={contact.calendly} target="_blank" rel="noopener noreferrer" aria-label={contact.booking.accessibleLabel} onClick={() => actions.emit("onBookingClick")} data-cursor={contact.cursor}><div>{contact.booking.label}<small>{contact.booking.detail}</small></div><span aria-hidden="true">↗</span></a>}
        </div>
        {contact.facts && contact.facts.length > 0 && <dl className="facts contact-facts reveal-meta">{contact.facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>}
        <div className="social-links reveal-meta scroll-layer" {...m.layer({ y: "32,0,-44", damping: "0.2", phase: "-0.04" })}>{resume && <a className="contact-cv" href={assetHref(resume.href)} download onClick={() => actions.emit("onResumeClick")}>{`${resume.label} ↓`}</a>}{contact.socials.map((link) => <a key={link.href} href={link.href} onClick={() => actions.emit("onSocialClick", { item: link })}>{`${link.label} ↗`}</a>)}</div>
      </div>
    </section>
  );
}

