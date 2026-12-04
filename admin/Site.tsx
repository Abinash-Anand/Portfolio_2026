import { useEffect, useMemo, useState } from "react";
import { PortfolioDocumentSchema } from "../src/schema/content.ts";
import { api, type Overview, type ProjectSummary, type Section } from "./api";
import { SectionForm } from "./forms/SectionForm";
import { ADVANCED_SECTION_KEYS, SECTION_FORM_SPECS, SITE_SECTION_LABELS } from "./forms/sectionSpecs";
import { Notice, PageHeader, message, useLoad } from "./ui";

const LABELS: Record<string, string> = {
  person: "Profile", navigation: "Navigation", hero: "Hero details", sections: "Section headings", projectDetail: "Case-study labels",
  experience: "Experience", technologies: "Engineering stack", disciplines: "Disciplines", education: "Education", about: "About", engineeringPrinciples: "Engineering principles",
  services: "Services", contact: "Contact & booking", resume: "Résumé", footer: "Footer", labels: "Interface labels",
};

export function SitePage({ overview }: { overview: Overview }) {
  return (
    <section>
      <PageHeader eyebrow="Content" title="Site content" />
      <ol className="rows">
        {overview.sections.map((section) => (
          <li key={section.key} className="row">
            <a className="row-title" href={`#/site/${section.key}`}>{LABELS[section.key] ?? section.key}<small>{section.key}</small></a>
            <span className={`status status--${section.hasDraft ? "draft" : "live"}`}>{section.hasDraft ? "Unpublished changes" : "Published"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function SectionEditor({ sectionKey, onSignedOut, onChanged, projects }: { sectionKey: string; onSignedOut: () => void; onChanged: () => void; projects: ProjectSummary[] }) {
  const { data, error, reload } = useLoad(() => api<Section>("GET", `/admin/sections/${sectionKey}`), [sectionKey], onSignedOut);
  const [value, setValue] = useState<unknown>(null);
  const [valueSectionKey, setValueSectionKey] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  useEffect(() => { if (data) { const next = structuredClone(data.draft ?? data.published); setValue(next); setValueSectionKey(data.key); setText(JSON.stringify(next, null, 2)); setDirty(false); } }, [data]);
  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#/"]');
      if (dirty && link && !confirm("You have unsaved changes. Leave this section and discard them?")) { event.preventDefault(); event.stopPropagation(); }
    };
    addEventListener("beforeunload", onLeave);
    document.addEventListener("click", onClick, true);
    return () => { removeEventListener("beforeunload", onLeave); document.removeEventListener("click", onClick, true); };
  }, [dirty]);
  const schemaResult = useMemo(() => {
    const schema = PortfolioDocumentSchema.shape[sectionKey as keyof typeof PortfolioDocumentSchema.shape] as { safeParse: (input: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } } | undefined;
    return schema?.safeParse(value);
  }, [sectionKey, value]);
  const fieldErrors = useMemo(() => {
    const errors: Record<string, string> = {};
    if (schemaResult && !schemaResult.success) for (const issue of schemaResult.error?.issues ?? []) {
      const path = issue.path.map(String).join(".");
      if (path && !errors[path]) errors[path] = issue.message;
    }
    return errors;
  }, [schemaResult]);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || data.key !== sectionKey || valueSectionKey !== sectionKey) return <p className="muted">Loading…</p>;

  let parseError: string | null = null;
  try { JSON.parse(text); } catch (failure) { parseError = `Not valid JSON: ${message(failure)}`; }
  const validationError = schemaResult && !schemaResult.success ? `${sectionKey} needs attention: ${schemaResult.error?.issues?.[0]?.message ?? "check the marked fields"}` : null;
  const hasForm = Boolean(SECTION_FORM_SPECS[sectionKey]) && !ADVANCED_SECTION_KEYS.has(sectionKey);

  async function save() {
    setNotice(null);
    try { await api("PUT", `/admin/sections/${sectionKey}`, { content: JSON.parse(text) }, { "if-match": String(data!.version) }); setNotice({ tone: "ok", text: "Draft saved. Publish to put it on the site." }); reload(); onChanged(); }
    catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  async function discard() {
    if (!confirm("Discard your unpublished changes to this section?")) return;
    try { await api("DELETE", `/admin/sections/${sectionKey}/draft`); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }

  return (
    <section>
      <PageHeader eyebrow="Site content" title={SITE_SECTION_LABELS[sectionKey] ?? LABELS[sectionKey] ?? sectionKey} actions={<>
        {data.draft !== null && <button className="button" onClick={discard}>Discard draft</button>}
        <button className="button button--primary" onClick={save} disabled={parseError !== null || validationError !== null}>Save draft</button>
      </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {(parseError || validationError) && <Notice tone="error">{parseError ?? validationError}</Notice>}
      <p className="muted">Edit the fields below, then save a draft. The dashboard checks this section and the whole site before saving. Publishing is a separate step.</p>
      {hasForm && <SectionForm fields={SECTION_FORM_SPECS[sectionKey]!} value={value} projects={projects} errors={fieldErrors} onChange={(next) => { setValue(next); setText(JSON.stringify(next, null, 2)); setDirty(true); setNotice(null); }} />}
      <details className="advanced-json">
        <summary>{hasForm ? "Advanced (JSON)" : "Advanced JSON editor"}</summary>
        <p className="muted">Use JSON for fields that do not have a dedicated control. Saving still validates the full section.</p>
        <textarea className="code code--tall" spellCheck={false} value={text} onChange={(event) => {
          setText(event.target.value); setDirty(true); setNotice(null);
          try { setValue(JSON.parse(event.target.value)); } catch { /* Keep invalid text visible and block saving. */ }
        }} aria-label={`${sectionKey} JSON`} />
      </details>
    </section>
  );
}
