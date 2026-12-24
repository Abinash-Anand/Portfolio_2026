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
  /** Phones: the label of the button that opens the links. Without it phones show the wordmark and contact only. */
  menuLabel: text.optional(),
});

// The name of the section in view, next to the wordmark (B01): taken from the section's own eyebrow on the page.
const sectionName = (section: Element) => section.querySelector(".section-kicker > span:last-child, .section-eyebrow, .about-education-label")?.textContent?.trim() ?? "";

function Navbar({ name, top, navigation, pages, current, menuLabel, actions }: BlockProps<z.infer<typeof props>>) {
  const home = current === "/";
  // On the home page an item scrolls to its section; elsewhere it opens the section's page (or home at that section).
  const target = (section: string) => {
    if (home) return { href: `#${section}`, onClick: undefined, currentPage: false };
    const to = pages[section] ?? `/#${section}`;
    const item = { to };
    return { href: actions.href("onNavigate", { item }) ?? to, onClick: actions.link("onNavigate", { item }), currentPage: to === current };
  };
  const homeItem = { to: "/" };
  const wordmark = home ? { href: `#${top}`, onClick: undefined } : { href: actions.href("onNavigate", { item: homeItem }) ?? "/", onClick: actions.link("onNavigate", { item: homeItem }) };
  const contact = target(navigation.contact.section);
  const [active, setActive] = useState<string>(navigation.initialSection);
  const [inView, setInView] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    // A held section (sheet rise, src/engine/motion.ts) stays in the band under the one rising over it, and later
    // sections always paint over earlier ones, so the section in view is the last one, in page order, in the band.
    const inBand = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? inBand.add(entry.target) : inBand.delete(entry.target)));
        const visible = [...document.querySelectorAll("main section[id]")].filter((section) => inBand.has(section)).pop();
        if (!visible) return;
        setActive(visible.id);
        setInView(sectionName(visible));
      },
      { rootMargin: "-35% 0px -55%" },
    );
    // Sections render as their views load (src/registry/lazy.tsx), so watch for new ones.
    const watched = new Set<Element>();
    const watch = () => document.querySelectorAll("main section[id]").forEach((section) => { if (!watched.has(section)) { watched.add(section); observer.observe(section); } });
    watch();
    const main = document.querySelector("main");
    const added = new MutationObserver(watch);
    if (main) added.observe(main, { childList: true, subtree: true });
    // The bar takes the tone of the section under it (Pass 2, 2026-12-07): over a dark section it turns dark instead of
    // showing a pale band. Sampled once per frame while scrolling.
    let frame = 0;
    const sample = () => {
      frame = 0;
      const bar = document.querySelector<HTMLElement>(".nav");
      let element = document.elementFromPoint(innerWidth / 2, (bar?.offsetHeight ?? 0) + 2);
      while (element && element !== document.body) {
        const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(getComputedStyle(element).backgroundColor);
        if (match && (match[4] === undefined || Number(match[4]) > 0.5)) {
          setDark((0.2126 * Number(match[1]) + 0.7152 * Number(match[2]) + 0.0722 * Number(match[3])) / 255 < 0.35);
          return;
        }
        element = element.parentElement;
      }
      setDark(false);
    };
    const onScroll = () => {
      setScrolled(scrollY > 24);
      if (!frame) frame = requestAnimationFrame(sample);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      added.disconnect();
      removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [current]);
  useEffect(() => setMenuOpen(false), [current]);
  useEffect(() => {
    if (!menuOpen) return;
    menu.current?.querySelector<HTMLElement>("a")?.focus();
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); } };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [menuOpen]);
  return (
    <header className={`nav ${scrolled ? "nav--scrolled" : ""}`} data-tone={dark ? "dark" : undefined} data-menu={menuOpen ? "open" : undefined}>
      <span className="nav-brand">
        <a className="wordmark" href={wordmark.href} onClick={wordmark.onClick}>{name}</a>
        {scrolled && inView && <span className="nav-section" aria-hidden="true">{inView}</span>}
      </span>
      <nav aria-label={navigation.label} id="site-menu" ref={menu}>
        {navigation.links.map(({ section, label }) => {
          const link = target(section);
          const on = home ? active === section : link.currentPage;
          return <a key={section} className={on ? "active" : ""} href={link.href} onClick={(event) => { setMenuOpen(false); link.onClick?.(event); }} aria-current={!home && on ? "page" : undefined}>{label}</a>;
        })}
        {menuLabel && <a className="nav-menu-contact" href={contact.href} onClick={(event) => { setMenuOpen(false); contact.onClick?.(event); actions.emit("onContactClick"); }}>{navigation.contact.label}</a>}
      </nav>
      <span className="nav-end">
        <a className="nav-contact" href={contact.href} onClick={(event) => { contact.onClick?.(event); actions.emit("onContactClick"); }} aria-current={contact.currentPage ? "page" : undefined} data-cursor={navigation.contact.cursor}>{`${navigation.contact.label} `}<span>↘</span></a>
        {menuLabel && <button type="button" ref={menuButton} className="nav-menu" aria-expanded={menuOpen} aria-controls="site-menu" onClick={() => setMenuOpen((open) => !open)}>{menuLabel}</button>}
      </span>
    </header>
  );
}

export const navbar = defineComponent({ props, component: Navbar, triggers: ["onContactClick", "onNavigate"] });
