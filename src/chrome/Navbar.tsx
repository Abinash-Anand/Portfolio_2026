import { useEffect, useState } from "react";
import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";

const props = z.object({
  name: text,
  /** Anchor of the page top (the wordmark's target). */
  top: text,
  navigation: z.object({
    label: text,
    initialSection: text,
    links: z.array(z.object({ section: text, label: text })),
    contact: z.object({ section: text, label: text, cursor: text }),
  }),
});

function Navbar({ name, top, navigation, actions }: BlockProps<z.infer<typeof props>>) {
  const [active, setActive] = useState<string>(navigation.initialSection);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("main section[id]")];
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: "-35% 0px -55%" },
    );
    sections.forEach((section) => observer.observe(section));
    const onScroll = () => setScrolled(scrollY > 24);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      removeEventListener("scroll", onScroll);
    };
  }, []);
  return (
    <header className={`nav ${scrolled ? "nav--scrolled" : ""}`}>
      <a className="wordmark" href={`#${top}`}>{name}</a>
      <nav aria-label={navigation.label}>
        {navigation.links.map(({ section: href, label }) => (
          <a key={href} className={active === href ? "active" : ""} href={`#${href}`}>{label}</a>
        ))}
      </nav>
      <a className="nav-contact" href={`#${navigation.contact.section}`} onClick={() => actions.emit("onContactClick")} data-cursor={navigation.contact.cursor}>{`${navigation.contact.label} `}<span>↘</span></a>
    </header>
  );
}

export const navbar = defineComponent({ props, component: Navbar, triggers: ["onContactClick"] });
