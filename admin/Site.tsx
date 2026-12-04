import { useEffect, useMemo, useState } from "react";
import type { z } from "zod";
import { PortfolioDocumentSchema } from "../src/schema/content.ts";
import { api, ApiError, type Overview, type Section } from "./api";
import { Notice, PageHeader, message, useLoad } from "./ui";
import { FormField, type FormContext } from "./forms/FormFields";
import { sectionForms } from "./forms/sections";

const LABELS: Record<string, string> = {
  person: "Person & hero", navigation: "Navigation", hero: "Hero details", sections: "Section headings", projectDetail: "Case-study labels",
  experience: "Experience", technologies: "Engineering stack", disciplines: "Disciplines", education: "Education", about: "About", engineeringPrinciples: "Engineering principles",
  services: "Services", contact: "Contact & booking", resume: "Résumé", footer: "Footer", labels: "Interface labels", results: "Results",
};

export function SitePage({ overview }: { overview: Overview }) {
  const status = new Map(overview.sections.map((section) => [section.key, section.hasDraft]));
  const areas = [...new Set(sectionForms.map((form) => form.area))];
  return (
    <section>
      <PageHeader eyebrow="Content" title="Site content" />
      {areas.map((area) => (
        <div key={area}>
          <h2 className="subhead">{area}</h2>
          <ol className="rows">
            {sectionForms.filter((form) => form.area === area && status.has(form.key)).map((form) => (
              <li key={form.key} className="row">
                <a className="row-title" href={`#/site/${form.key}`}>{form.title}</a>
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
      reload(); onChanged();
    } catch (failure) {
      setNotice({ tone: "error", text: failure instanceof ApiError && failure.status === 409 && /changed since/.test(failure.message) ? "This changed in another tab. Reload to see the latest version." : message(failure) });
    }
  }
  async function discard() {
    if (!confirm("Discard your unpublished changes to this section?")) return;
    try { await api("DELETE", `/admin/sections/${sectionKey}/draft`); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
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
      {form?.intro && <p className="muted">{form.intro}</p>}
      <form className="form" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        {form ? <FormField spec={form.root} value={value} path={[]} ctx={ctx} onChange={edit} /> : null}
      </form>
      <details className="advanced" onToggle={(event) => { if ((event.target as HTMLDetailsElement).open) setAdvanced(JSON.stringify(value, null, 2)); }} open={!form}>
        <summary>Advanced: edit as JSON</summary>
        <textarea className="code code--tall" spellCheck={false} value={advanced} onChange={(event) => setAdvanced(event.target.value)} aria-label={`${title} as JSON`} />
        <button type="button" className="button" onClick={applyJson}>Apply JSON to the form</button>
      </details>
    </section>
  );
}

/** Warns before leaving a screen with unsaved changes (closing the tab or following a dashboard link). */
function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    const click = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href^='#/']");
      if (link && !confirm("You have unsaved changes. Leave without saving?")) { event.preventDefault(); event.stopPropagation(); }
    };
    addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => { removeEventListener("beforeunload", unload); document.removeEventListener("click", click, true); };
  }, [dirty]);
}
