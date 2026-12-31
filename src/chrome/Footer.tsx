import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";
import { assetHref } from "../engine/assets.ts";

const props = z.object({
  top: text,
  person: z.object({ name: text, role: text }),
  footer: z.object({ statement: text, backToTop: text }),
  resume: z.object({ label: text, href: text }).nullish(),
  /** Legal pages (website audit 2026-12-31): page key in content.pages → its path. A link shows only for a filled-in page. */
  legal: z.record(z.string(), z.string()).default({}),
  pages: z.record(z.string(), z.unknown()).optional(),
});

const titled = (page: unknown): page is { title: string } => typeof page === "object" && page !== null && typeof (page as { title?: unknown }).title === "string";

function Footer({ top, person, footer, resume, legal, pages, actions }: BlockProps<z.infer<typeof props>>) {
  const links = Object.entries(legal).flatMap(([key, path]) => (titled(pages?.[key]) ? [{ path, label: pages[key].title }] : []));
  return <footer><span>{`${person.name} · ${person.role}`}</span><span>{footer.statement}{resume && <> <a href={assetHref(resume.href)} download onClick={() => actions.emit("onResumeClick")}>{resume.label}</a></>}{links.length > 0 && <> <span className="footer-legal-links">{links.map((link) => <a key={link.path} className="footer-legal" href={assetHref(link.path)}>{link.label}</a>)}</span></>}</span><a href={`#${top}`}>{footer.backToTop}</a></footer>;
}

export const footer = defineComponent({ props, component: Footer, triggers: ["onResumeClick"] });
