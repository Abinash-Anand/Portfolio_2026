import { useEffect, useRef, useState } from "react";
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
  /** The page each section has of its own (`{ "work": "/projects" }`); off the home page items link there. */
  pages: z.record(z.string(), z.string().regex(/^\/(?!\/)[^\s\\]*$/, "must be a site path such as /projects")).default({}),
  /** The rendered page's path (`$route.path`). */
  current: z.string().default("/"),
  /** Phones (≤ 800 px) fold the links into one disclosure: its visible label while closed and while open. */
  menu: z.object({ open: text, close: text }).optional(),
});

function Navbar({ name, top, navigation, pages, current, menu, actions }: BlockProps<z.infer<typeof props>>) {
  const home = current === "/";
  // An item opens its section's page (`pages`); a section without a page of its own is scrolled to on the home page
  // (or opened as home at that section elsewhere).
  const target = (section: string) => {
    if (home && !pages[section]) return { href: `#${section}`, onClick: undefined, currentPage: false };
    const to = pages[section] ?? `/#${section}`;
    const item = { to };
    return { href: actions.href("onNavigate", { item }) ?? to, onClick: actions.link("onNavigate", { item }), currentPage: to === current };
  };
  const homeItem = { to: "/" };
  const wordmark = home ? { href: `#${top}`, onClick: undefined } : { href: actions.href("onNavigate", { item: homeItem }) ?? "/", onClick: actions.link("onNavigate", { item: homeItem }) };
  const contact = target(navigation.contact.section);
  const [active, setActive] = useState<string>(navigation.initialSection);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setMenuOpen(false), [current]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      toggle.current?.focus();
    };
    const onPointer = (event: PointerEvent) => { if (!(event.target as Element).closest?.(".nav")) setMenuOpen(false); };
    addEventListener("keydown", onKey);
    addEventListener("pointerdown", onPointer);
    return () => { removeEventListener("keydown", onKey); removeEventListener("pointerdown", onPointer); };
  }, [menuOpen]);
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
  }, [current]);
  return (
    <header className={`nav ${scrolled ? "nav--scrolled" : ""} ${menuOpen ? "nav--menu-open" : ""}`}>
      <a className="wordmark" href={wordmark.href} onClick={wordmark.onClick}>{name}</a>
      {menu && <button ref={toggle} type="button" className="nav-menu-toggle" aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? menu.close : menu.open}</button>}
      <nav id="primary-navigation" aria-label={navigation.label} onClick={(event) => { if ((event.target as Element).closest("a")) setMenuOpen(false); }}>
        {navigation.links.map(({ section, label }) => {
          const link = target(section);
          const scrolls = home && !pages[section];
          const on = scrolls ? active === section : link.currentPage;
          return <a key={section} className={on ? "active" : ""} href={link.href} onClick={link.onClick} aria-current={!scrolls && on ? "page" : undefined}>{label}</a>;
        })}
      </nav>
      <a className="nav-contact" href={contact.href} onClick={(event) => { contact.onClick?.(event); actions.emit("onContactClick"); }} aria-current={contact.currentPage ? "page" : undefined} data-cursor={navigation.contact.cursor}>{`${navigation.contact.label} `}<span>↘</span></a>
    </header>
  );
}

export const navbar = defineComponent({ props, component: Navbar, triggers: ["onContactClick", "onNavigate"] });
