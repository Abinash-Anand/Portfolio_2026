import { useEffect, useMemo, useState } from "react";
import { validatePortfolioMetadata } from "../src/app/application/repositoryContract";
import { api, ApiError, type ProjectDetail, type Section } from "./api";
import { Field, Notice, PageHeader, go, message, useLoad } from "./ui";
import { statusLabel } from "./Projects";
import { CaseStudyChapters } from "./forms/CaseStudyChapters";

type Link = { kind: "repository" | "demo" | "documentation" | "evidence" | "other"; label: string; href: string };
const BASIC = ["title", "summary", "category", "kicker", "role", "year", "stack", "highlights", "links", "disciplines"] as const;
const LINK_KINDS: Link["kind"][] = ["repository", "demo", "documentation", "evidence", "other"];
const CASE_STUDY_CHAPTERS = ["overview", "context", "problem", "role", "architecture", "implementation"];

type Form = { title: string; summary: string; category: string; kicker: string; role: string; year: string; stack: string; highlights: string; links: Link[]; disciplines: string[]; caseStudyContent: Record<string, unknown> | null; caseStudyExtra: string; advanced: string };

function toForm(metadata: Record<string, unknown>, slug: string): Form {
  const caseStudyContent = metadata.caseStudyContent && typeof metadata.caseStudyContent === "object" ? structuredClone(metadata.caseStudyContent as Record<string, unknown>) : null;
  const caseStudyExtra = caseStudyContent ? Object.fromEntries(Object.entries(caseStudyContent).filter(([key]) => key !== "projectSlug" && !CASE_STUDY_CHAPTERS.includes(key))) : {};
  const advanced = Object.fromEntries(Object.entries(metadata).filter(([key]) => !(BASIC as readonly string[]).includes(key) && key !== "schemaVersion" && key !== "order" && key !== "caseStudyContent"));
  const text = (key: string) => (typeof metadata[key] === "string" ? (metadata[key] as string) : "");
  return {
    title: text("title"), summary: text("summary"), category: text("category"), kicker: text("kicker"), role: text("role"), year: text("year"),
    stack: ((metadata.stack as string[] | undefined) ?? []).join(", "), highlights: ((metadata.highlights as string[] | undefined) ?? []).join("\n"),
    links: ((metadata.links as Link[] | undefined) ?? []).map((link) => ({ ...link })),
    disciplines: ((metadata.disciplines as string[] | undefined) ?? []).slice(), caseStudyContent: caseStudyContent ? { ...caseStudyContent, projectSlug: slug } : null,
    caseStudyExtra: JSON.stringify(caseStudyExtra, null, 2), advanced: JSON.stringify(advanced, null, 2),
  };
}

/** Form → metadata; empty optional fields are omitted (the site renders nothing for them). */
function toMetadata(form: Form, slug: string): { metadata?: Record<string, unknown>; error?: string } {
  let advanced: Record<string, unknown>;
  try {
    advanced = form.advanced.trim() ? JSON.parse(form.advanced) : {};
    if (!advanced || typeof advanced !== "object" || Array.isArray(advanced)) return { error: "Case study & advanced must be a JSON object." };
  } catch (error) {
    return { error: `Case study & advanced is not valid JSON: ${error instanceof Error ? error.message : ""}` };
  }
  let caseStudyExtra: Record<string, unknown>;
  try {
    caseStudyExtra = form.caseStudyExtra.trim() ? JSON.parse(form.caseStudyExtra) : {};
    if (!caseStudyExtra || typeof caseStudyExtra !== "object" || Array.isArray(caseStudyExtra)) return { error: "Other case-study details must be a JSON object." };
  } catch (error) { return { error: `Other case-study details are not valid JSON: ${error instanceof Error ? error.message : ""}` }; }
  const metadata: Record<string, unknown> = { schemaVersion: 1, ...advanced, title: form.title.trim() };
  for (const key of ["summary", "category", "kicker", "role", "year"] as const) if (form[key].trim()) metadata[key] = form[key].trim();
  const stack = form.stack.split(",").map((item) => item.trim()).filter(Boolean);
  if (stack.length) metadata.stack = stack;
  const highlights = form.highlights.split("\n").map((item) => item.trim()).filter(Boolean);
  if (highlights.length) metadata.highlights = highlights;
  const links = form.links.filter((link) => link.label.trim() || link.href.trim()).map((link) => ({ kind: link.kind, label: link.label.trim(), href: link.href.trim() }));
  if (links.length) metadata.links = links;
  if (form.disciplines.length) metadata.disciplines = form.disciplines;
  if (form.caseStudyContent || Object.keys(caseStudyExtra).length) metadata.caseStudyContent = { ...caseStudyExtra, ...(form.caseStudyContent ?? {}), projectSlug: slug };
  return { metadata };
}

function advancedCaseStudyFile(value: string): boolean {
  try { const advanced = JSON.parse(value) as { caseStudy?: unknown }; return Boolean(advanced.caseStudy); }
  catch { return false; }
}

export function ProjectEditor({ slug, onSignedOut, onChanged }: { slug: string; onSignedOut: () => void; onChanged: () => void }) {
  const { data, error, reload } = useLoad(() => api<ProjectDetail>("GET", `/admin/projects/${encodeURIComponent(slug)}`), [slug], onSignedOut);
  const disciplineData = useLoad(() => api<Section>("GET", "/admin/sections/disciplines"), [], onSignedOut);
  const [form, setForm] = useState<Form | null>(null);
  const [settings, setSettings] = useState({ visible: false, repositoryUrl: "", liveUrl: "" });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!data) return;
    setForm(toForm((data.draft ?? data.published ?? { title: slug }) as Record<string, unknown>, slug));
    setSettings({ visible: data.visible, repositoryUrl: data.repositoryUrl ?? "", liveUrl: data.liveUrl ?? "" });
    setDirty(false);
  }, [data, slug]);

  const built = useMemo(() => (form ? toMetadata(form, slug) : {}), [form, slug]);
  const validation = useMemo(() => {
    if (built.error) return built.error;
    if (!built.metadata) return null;
    if (!String(built.metadata.title ?? "").trim()) return "Title is required.";
    try { validatePortfolioMetadata(built.metadata, slug); return null; } catch (failure) { return message(failure); }
  }, [built, slug]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key === "s") { event.preventDefault(); void save(); } };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    addEventListener("beforeunload", onLeave);
    return () => removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || !form) return <p className="muted">Loading…</p>;

  const update = (patch: Partial<Form>) => { setForm({ ...form, ...patch }); setDirty(true); };
  async function save() {
    if (!built.metadata || validation || saving) return;
    setSaving(true); setNotice(null);
    try {
      await api("PUT", `/admin/projects/${encodeURIComponent(slug)}/draft`, { metadata: built.metadata }, { "if-match": String(data!.version) });
      setNotice({ tone: "ok", text: "Draft saved. Publish to put it on the site." });
      reload(); onChanged();
    } catch (failure) {
      setNotice({ tone: "error", text: failure instanceof ApiError && failure.status === 409 ? `${failure.message} Your edits are still here; copy them before reloading.` : message(failure) });
    } finally { setSaving(false); }
  }
  async function saveSettings() {
    setNotice(null);
    try { await api("PATCH", `/admin/projects/${encodeURIComponent(slug)}`, { visible: settings.visible, repositoryUrl: settings.repositoryUrl.trim() || null, liveUrl: settings.liveUrl.trim() || null }); setNotice({ tone: "ok", text: "Settings saved." }); reload(); onChanged(); }
    catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  async function discard() {
    if (!confirm("Discard your unpublished changes to this project?")) return;
    try { await api("DELETE", `/admin/projects/${encodeURIComponent(slug)}/draft`); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  async function remove() {
    if (prompt(`Type ${slug} to delete this project. It leaves the site at the next publish.`) !== slug) return;
    try { await api("DELETE", `/admin/projects/${encodeURIComponent(slug)}`); onChanged(); go("projects"); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }

  return (
    <section>
      <PageHeader eyebrow={`/projects/${slug} · ${statusLabel({ published: data.published !== null, hasDraft: data.draft !== null })}`} title={form.title || slug}
        actions={<>
          {data.draft && data.published && <button className="button" onClick={discard}>Discard draft</button>}
          <button className="button button--primary" onClick={save} disabled={saving || validation !== null}>{saving ? "Saving…" : dirty ? "Save draft" : "Saved"}</button>
        </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {validation && <Notice tone="error">{validation}</Notice>}

      <fieldset className="panel">
        <legend>Basics</legend>
        <Field label="Title"><input value={form.title} onChange={(event) => update({ title: event.target.value })} /></Field>
        <Field label="Summary" hint="One or two sentences on the project row and at the top of the case study."><textarea rows={3} value={form.summary} onChange={(event) => update({ summary: event.target.value })} /></Field>
        <div className="grid-3">
          <Field label="Category"><input value={form.category} onChange={(event) => update({ category: event.target.value })} /></Field>
          <Field label="Role"><input value={form.role} onChange={(event) => update({ role: event.target.value })} /></Field>
          <Field label="Year"><input value={form.year} onChange={(event) => update({ year: event.target.value })} /></Field>
        </div>
        <Field label="Kicker" hint="Optional short label above the case-study title; defaults to the category."><input value={form.kicker} onChange={(event) => update({ kicker: event.target.value })} /></Field>
        <Field label="Stack" hint="Comma-separated."><input value={form.stack} onChange={(event) => update({ stack: event.target.value })} /></Field>
        <Field label="Highlights" hint="One per line. A leading number (e.g. “230+ automated tests”) is shown large."><textarea rows={4} value={form.highlights} onChange={(event) => update({ highlights: event.target.value })} /></Field>
      </fieldset>

      <fieldset className="panel">
        <legend>Links</legend>
        {form.links.map((link, index) => (
          <div className="link-row" key={index}>
            <select aria-label="Link kind" value={link.kind} onChange={(event) => update({ links: form.links.map((item, position) => position === index ? { ...item, kind: event.target.value as Link["kind"] } : item) })}>{LINK_KINDS.map((kind) => <option key={kind}>{kind}</option>)}</select>
            <input aria-label="Link label" placeholder="Label" value={link.label} onChange={(event) => update({ links: form.links.map((item, position) => position === index ? { ...item, label: event.target.value } : item) })} />
            <input aria-label="Link URL" placeholder="https://…" value={link.href} onChange={(event) => update({ links: form.links.map((item, position) => position === index ? { ...item, href: event.target.value } : item) })} />
            <button className="icon" aria-label="Remove link" onClick={() => update({ links: form.links.filter((_, position) => position !== index) })}>×</button>
          </div>
        ))}
        <button className="link" onClick={() => update({ links: [...form.links, { kind: "repository", label: "", href: "" }] })}>Add link</button>
      </fieldset>

      <fieldset className="panel">
        <legend>Disciplines</legend>
        {disciplineData.error && <Notice tone="error">{disciplineData.error}</Notice>}
        {((disciplineData.data?.draft ?? disciplineData.data?.published ?? []) as { id: string; label: string; summary: string }[]).map((discipline) => <label className="toggle discipline-option" key={discipline.id}>
          <input type="checkbox" checked={form.disciplines.includes(discipline.id)} onChange={(event) => update({ disciplines: event.target.checked ? [...form.disciplines, discipline.id] : form.disciplines.filter((id) => id !== discipline.id) })} />
          <span>{discipline.label}<small>{discipline.summary}</small></span>
        </label>)}
        {disciplineData.data && !((disciplineData.data.draft ?? disciplineData.data.published) as unknown[]).length && <p className="muted">Add disciplines in Site content before tagging this project.</p>}
      </fieldset>

      <fieldset className="panel">
        <legend>Case-study chapters</legend>
        {advancedCaseStudyFile(form.advanced)
          ? <p className="muted">This project uses a repository case-study file. Its chapters remain available in Advanced JSON.</p>
          : <CaseStudyChapters slug={slug} value={form.caseStudyContent} onChange={(caseStudyContent) => update({ caseStudyContent })} />}
        {form.caseStudyContent && <Field label="Other case-study details (Advanced JSON)" hint="Decisions, results, metrics, diagrams, visuals and additional structured content."><textarea className="code" rows={10} spellCheck={false} value={form.caseStudyExtra} onChange={(event) => update({ caseStudyExtra: event.target.value })} /></Field>}
      </fieldset>

      <fieldset className="panel">
        <legend>Other project details (Advanced JSON)</legend>
        <p className="muted">Narrative, implementation, visuals and metadata not covered by the fields above. Checked against the same rules the site uses as you type.</p>
        <textarea className="code" rows={18} spellCheck={false} value={form.advanced} onChange={(event) => update({ advanced: event.target.value })} />
      </fieldset>

      <fieldset className="panel">
        <legend>On the site</legend>
        <label className="toggle"><input type="checkbox" checked={settings.visible} onChange={(event) => setSettings({ ...settings, visible: event.target.checked })} /> Shown on site</label>
        <div className="grid-2">
          <Field label="Repository URL" hint="Optional link; nothing is read from it."><input value={settings.repositoryUrl} onChange={(event) => setSettings({ ...settings, repositoryUrl: event.target.value })} /></Field>
          <Field label="Live URL"><input value={settings.liveUrl} onChange={(event) => setSettings({ ...settings, liveUrl: event.target.value })} /></Field>
        </div>
        <div className="panel-actions"><button className="button" onClick={saveSettings}>Save settings</button><button className="button button--danger" onClick={remove}>Delete project</button></div>
      </fieldset>
    </section>
  );
}
