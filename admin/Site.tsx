import { useEffect, useMemo, useState } from "react";
import type { z } from "zod";
import { PortfolioDocumentSchema } from "../src/schema/content.ts";
import { api, ApiError, type Overview, type Section } from "./api";
import { AgentBadge, Notice, PageHeader, RestoreUnsaved, message, useLoad, useUnsavedBackup, useUnsavedGuard } from "./ui";
import { FormField, type FormContext } from "./forms/FormFields";
import { sectionForms, siteAreas } from "./forms/sections";
import { ReviewPanel, at, setAt, type Part } from "./Review";
import { humanize } from "./forms/spec.ts";

const itemName = (item: unknown, index: number) => {
  const record = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  const name = [record.title, record.label, record.name, record.company, record.role, record.value].find((entry) => typeof entry === "string" && entry.trim());
  return name ? String(name) : `Entry ${index + 1}`;
};
/** A section's parts for the review (D2.2): one per entry of a list, one per field of an object. */
function sectionParts(published: unknown, current: unknown): Part[] {
  if (Array.isArray(current) || Array.isArray(published)) {
    const length = Math.max(Array.isArray(current) ? current.length : 0, Array.isArray(published) ? published.length : 0);
    return Array.from({ length }, (_, index) => ({ id: String(index), path: [index], label: itemName(at(current, [index]) ?? at(published, [index]), index) }));
  }
  const keys = new Set([...Object.keys((published as object | null) ?? {}), ...Object.keys((current as object | null) ?? {})]);
  return [...keys].map((key) => ({ id: key, path: [key], label: humanize(key) }));
}
/** Puts one part back to its published version; a list entry the site does not have is removed. */
function revertPart(published: unknown, current: unknown, part: Part): unknown {
  if (!Array.isArray(current)) return setAt(current, part.path, at(published, part.path));
  const index = part.path[0] as number;
  const original = Array.isArray(published) ? published[index] : undefined;
  if (original === undefined) return current.filter((_, position) => position !== index);
  if (index >= current.length) return [...current, original];
  return current.map((item, position) => (position === index ? original : item));
}

const LABELS: Record<string, string> = {
  person: "Person & hero", navigation: "Navigation", hero: "Hero details", sections: "Section headings", projectDetail: "Case-study labels",
  experience: "Experience", technologies: "Engineering stack", disciplines: "Disciplines", education: "Education", about: "About", engineeringPrinciples: "Engineering principles",
  services: "Services", contact: "Contact & booking", resume: "Résumé", footer: "Footer", labels: "Interface labels", results: "Results",
};

export function SitePage({ overview }: { overview: Overview }) {
  const status = new Map(overview.sections.map((section) => [section.key, section.hasDraft]));
  const agents = new Map(overview.sections.map((section) => [section.key, section.agentDraft]));
  const areas = siteAreas.filter((area) => sectionForms.some((form) => form.area === area));
  return (
    <section>
      <PageHeader eyebrow="Content" title="Site content" />
      {areas.map((area) => (
        <div key={area}>
          <h2 className="subhead">{area}</h2>
          <ol className="rows">
            {sectionForms.filter((form) => form.area === area && status.has(form.key)).map((form) => (
              <li key={form.key} className="row">
                <a className="row-title" href={`#/site/${form.key}`}>{form.title}<small>{form.shownOn}</small><AgentBadge draft={agents.get(form.key)} /></a>
                <span className={`status status--${status.get(form.key) ? "draft" : "live"}`}>{status.get(form.key) ? "Unpublished changes" : "Published"}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}

export function SectionEditor({ sectionKey, overview, onSignedOut, onChanged }: { sectionKey: string; overview: Overview; onSignedOut: () => void; onChanged: () => void }) {
  const form = sectionForms.find((entry) => entry.key === sectionKey);
  const { data, error, reload } = useLoad(() => Promise.all([
    api<Section>("GET", `/admin/sections/${sectionKey}`),
    sectionKey === "experience" ? api<Section>("GET", "/admin/sections/disciplines").catch(() => null) : Promise.resolve(null),
  ]), [sectionKey], onSignedOut);
  const [value, setValue] = useState<unknown>(undefined);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [advanced, setAdvanced] = useState("");
  useEffect(() => { if (data) { setValue(data[0].draft ?? data[0].published ?? (sectionKey === "results" ? [] : null)); setDirty(false); } }, [data, sectionKey]);
  useUnsavedGuard(dirty);
  const backup = useUnsavedBackup<unknown>(`section:${sectionKey}`, value === undefined ? null : value, dirty, value === undefined ? undefined : data?.[0].version);
  const schema = (PortfolioDocumentSchema.shape as Record<string, z.ZodType>)[sectionKey];
  const errors = useMemo(() => {
    const result = schema?.safeParse(value);
    return new Map(result && !result.success ? result.error.issues.map((issue) => [issue.path.join("."), issue.message] as const) : []);
  }, [schema, value]);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || value === undefined) return <p className="muted">Loading…</p>;
  const [section, disciplines] = data;
  const ctx: FormContext = {
    errors,
    projects: overview.projects.map((project) => ({ slug: project.slug, title: project.title })),
    experiences: overview.experiences,
    disciplines: (((disciplines?.draft ?? disciplines?.published) as { id: string; label: string }[] | null) ?? []),
  };
  const edit = (next: unknown) => { setValue(next); setDirty(true); setNotice(null); };

  async function save() {
    setNotice(null);
    try {
      await api("PUT", `/admin/sections/${sectionKey}`, { content: value }, { "if-match": String(section.version) });
      setDirty(false);
      setNotice({ tone: "ok", text: "Draft saved. Publish to put it on the site." });
      backup.clear(); reload(); onChanged();
    } catch (failure) {
      setNotice({ tone: "error", text: failure instanceof ApiError && failure.status === 409 && /changed since/.test(failure.message) ? "This changed in another tab. Reload to see the latest version." : message(failure) });
    }
  }
  async function discard() {
    if (!confirm("Discard your unpublished changes to this section?")) return;
    try { await api("DELETE", `/admin/sections/${sectionKey}/draft`); backup.clear(); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  function applyJson() {
    try { edit(JSON.parse(advanced)); } catch (failure) { setNotice({ tone: "error", text: `Not valid JSON: ${message(failure)}` }); }
  }

  const title = form?.title ?? LABELS[sectionKey] ?? sectionKey;
  return (
    <section>
      <PageHeader eyebrow={form?.area ?? "Site content"} title={title} actions={<>
        {section.draft !== null && <button className="button" onClick={discard}>Discard draft</button>}
        <button className="button button--primary" onClick={save} disabled={errors.size > 0}>Save draft</button>
      </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {errors.size > 0 && <Notice tone="error">{`${errors.size === 1 ? "One field needs" : `${errors.size} fields need`} attention before saving.`}</Notice>}
      {dirty && <p className="muted" role="status">Unsaved changes</p>}
      <RestoreUnsaved backup={backup.offer} version={section.version} onRestore={(saved) => { edit(saved); backup.dismiss(); }} onDiscard={backup.clear} />
      {form && <p className="muted">{form.shownOn}{form.intro ? ` ${form.intro}` : ""}</p>}
      {section.agentNote && (
        <ReviewPanel note={section.agentNote} parts={sectionParts(section.published, value)} published={section.published} current={value} dirty={dirty}
          onRevert={(part) => edit(revertPart(section.published, value, part))}
          onDone={async () => { try { await api("DELETE", `/admin/agent-notes/section/${sectionKey}`); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); } }} />
      )}
      <form className="form" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        {form ? <FormField spec={form.root} value={value} path={[]} ctx={ctx} onChange={edit} /> : null}
      </form>
      <details className="advanced" onToggle={(event) => { if ((event.target as HTMLDetailsElement).open) setAdvanced(JSON.stringify(value, null, 2)); }} open={!form}>
        <summary>Advanced: edit as JSON</summary>
        <p className="muted">Rarely needed: every field above has a form. Applying replaces the form with this JSON; nothing is saved until Save draft.</p>
        <textarea className="code code--tall" spellCheck={false} value={advanced} onChange={(event) => setAdvanced(event.target.value)} aria-label={`${title} as JSON`} />
        <button type="button" className="button" onClick={applyJson}>Apply JSON to the form</button>
      </details>
    </section>
  );
}
