import { useEffect, useMemo, useState } from "react";
import { validatePortfolioMetadata } from "../src/app/application/repositoryContract";
import { ProjectMetadataSchema } from "../src/schema/content.ts";
import { api, ApiError, type Overview, type ProjectDetail, type Section } from "./api";
import { FormField, FormFields, type FormContext } from "./forms/FormFields";
import { architectureFields, architectureStoryFields, caseStudyLinkFields, decisionFields, learningFields, principleFields, projectFields, storyFields } from "./forms/content";
import { ConfirmDialog, EmptyParts, Field, Notice, PageHeader, RestoreUnsaved, Tabs, go, message, useLoad, useUnsavedBackup, useUnsavedGuard } from "./ui";
import { statusLabel } from "./Projects";
import { completeness, score, type Completeness } from "./completeness";
import { ReviewPanel, at, setAt, type Part } from "./Review";
import { humanize } from "./forms/spec.ts";

type Link = { kind: "repository" | "demo" | "documentation" | "evidence" | "other"; label: string; href: string };
const BASIC = ["title", "summary", "category", "kicker", "role", "year", "outcome", "result", "stack", "highlights", "links", "disciplines", "featured", "caseStudyContent", "tiers", "layers", "principles", "media", "demo", "visual", "facts", "walkthroughChapters", "screens", "photos"] as const;
const LINK_KINDS: Link["kind"][] = ["repository", "demo", "documentation", "evidence", "other"];
type TabId = "essentials" | "story" | "architecture" | "decisions" | "learnings" | "settings";
// The tabs follow the parts of the case-study page, so what you fill in reads in the order a visitor sees it.
const TABS: readonly { id: TabId; title: string }[] = [
  { id: "essentials", title: "Essentials" }, { id: "story", title: "Story" }, { id: "architecture", title: "Architecture" },
  { id: "decisions", title: "Decisions" }, { id: "learnings", title: "Learnings" }, { id: "settings", title: "Links & settings" },
];

// Where each part of a project is edited, and its name in the review (D2.2).
const PART_TABS: Record<string, TabId> = {
  title: "essentials", summary: "essentials", category: "essentials", kicker: "essentials", role: "essentials", year: "essentials", stack: "essentials", media: "essentials", demo: "essentials", outcome: "essentials",
  result: "essentials", facts: "essentials", walkthroughChapters: "essentials", screens: "essentials", photos: "essentials", disciplines: "essentials", highlights: "essentials", visual: "essentials", featured: "essentials",
  "caseStudyContent.problem": "story", "caseStudyContent.context": "story", "caseStudyContent.role": "story", "caseStudyContent.constraints": "story", "caseStudyContent.overview": "story", "caseStudyContent.challenges": "story",
  layers: "architecture", tiers: "architecture", "caseStudyContent.architecture": "architecture", "caseStudyContent.implementation": "architecture", "caseStudyContent.visuals": "architecture",
  "caseStudyContent.technicalDecisions": "decisions", principles: "decisions", "caseStudyContent.learnings": "learnings", "caseStudyContent.results": "learnings",
  links: "settings", "caseStudyContent.links": "settings",
};
const PART_LABELS: Record<string, string> = { media: "Cover image or video", demo: "Walkthrough video", facts: "Fact sheet", walkthroughChapters: "Walkthrough chapters", visual: "Row drawing", result: "Headline result", layers: "Layer chapters", tiers: "Architecture tiers", "caseStudyContent.architecture": "Architecture text", "caseStudyContent.technicalDecisions": "Decisions", "caseStudyContent.role": "Your role (case study)", "caseStudyContent.links": "Case-study links", "caseStudyContent.results": "Documented results", "caseStudyContent.visuals": "Diagrams and visuals" };

/** Every part of a project the review compares: top-level fields, and the case study one part at a time. */
function projectParts(...values: (Record<string, unknown> | null | undefined)[]): Part[] {
  const keys = new Set(values.flatMap((value) => Object.keys(value ?? {})).filter((key) => !["schemaVersion", "order", "caseStudyContent"].includes(key)));
  const study = new Set(values.flatMap((value) => Object.keys((value?.caseStudyContent as Record<string, unknown> | undefined) ?? {})).filter((key) => key !== "projectSlug"));
  const part = (path: string[]): Part => { const id = path.join("."); return { id, path, label: PART_LABELS[id] ?? humanize(path[path.length - 1]!), tab: PART_TABS[id] ?? "settings" }; };
  return [...[...keys].map((key) => part([key])), ...[...study].map((key) => part(["caseStudyContent", key]))];
}

type Highlight = string | { text: string; evidence: string; discipline?: string };
type Form = { title: string; summary: string; category: string; kicker: string; role: string; year: string; outcome: string; result: { value: string; label: string } | undefined; media: Record<string, unknown> | undefined; demo: Record<string, unknown> | undefined; visual: Record<string, unknown> | undefined; facts: unknown[]; walkthroughChapters: unknown[]; screens: unknown[]; photos: unknown[]; stack: string; highlights: Highlight[]; disciplines: string[]; featured: boolean; caseStudy: Record<string, unknown> | undefined; architecture: Record<string, unknown[]>; links: Link[]; advanced: string };

export function toForm(metadata: Record<string, unknown>): Form {
  const advanced = Object.fromEntries(Object.entries(metadata).filter(([key]) => !(BASIC as readonly string[]).includes(key) && key !== "schemaVersion" && key !== "order"));
  const text = (key: string) => (typeof metadata[key] === "string" ? (metadata[key] as string) : "");
  return {
    title: text("title"), summary: text("summary"), category: text("category"), kicker: text("kicker"), role: text("role"), year: text("year"), outcome: text("outcome"),
    result: metadata.result as Form["result"], media: metadata.media as Form["media"], demo: metadata.demo as Form["demo"], visual: metadata.visual as Form["visual"],
    facts: [...((metadata.facts as unknown[] | undefined) ?? [])], walkthroughChapters: [...((metadata.walkthroughChapters as unknown[] | undefined) ?? [])],
    screens: [...((metadata.screens as unknown[] | undefined) ?? [])], photos: [...((metadata.photos as unknown[] | undefined) ?? [])],
    stack: ((metadata.stack as string[] | undefined) ?? []).join(", "), highlights: [...((metadata.highlights as Highlight[] | undefined) ?? [])],
    disciplines: [...((metadata.disciplines as string[] | undefined) ?? [])], featured: metadata.featured === true, caseStudy: metadata.caseStudyContent as Record<string, unknown> | undefined,
    architecture: { tiers: (metadata.tiers as unknown[] | undefined) ?? [], layers: (metadata.layers as unknown[] | undefined) ?? [], principles: (metadata.principles as unknown[] | undefined) ?? [] },
    links: ((metadata.links as Link[] | undefined) ?? []).map((link) => ({ ...link })), advanced: JSON.stringify(advanced, null, 2),
  };
}

/** Form → metadata; empty optional fields are omitted (the site renders nothing for them). */
export function toMetadata(form: Form): { metadata?: Record<string, unknown>; error?: string } {
  let advanced: Record<string, unknown>;
  try {
    advanced = form.advanced.trim() ? JSON.parse(form.advanced) : {};
    if (!advanced || typeof advanced !== "object" || Array.isArray(advanced)) return { error: "Case study & advanced must be a JSON object." };
  } catch (error) {
    return { error: `Case study & advanced is not valid JSON: ${error instanceof Error ? error.message : ""}` };
  }
  const metadata: Record<string, unknown> = { schemaVersion: 1, ...advanced, title: form.title.trim() };
  for (const key of ["summary", "category", "kicker", "role", "year", "outcome"] as const) if (form[key].trim()) metadata[key] = form[key].trim();
  if (form.result?.value.trim() && form.result.label.trim()) metadata.result = { value: form.result.value.trim(), label: form.result.label.trim() };
  if (form.media) metadata.media = form.media;
  if (form.demo) metadata.demo = form.demo;
  if (form.visual) metadata.visual = form.visual;
  for (const key of ["facts", "walkthroughChapters", "screens", "photos"] as const) if (form[key].length) metadata[key] = form[key];
  metadata.featured = form.featured;
  const stack = form.stack.split(",").map((item) => item.trim()).filter(Boolean);
  if (stack.length) metadata.stack = stack;
  const highlights = form.highlights.filter((item) => (typeof item === "string" ? item.trim() : item.text.trim()));
  if (highlights.length) metadata.highlights = highlights;
  if (form.disciplines.length) metadata.disciplines = form.disciplines;
  if (form.caseStudy) metadata.caseStudyContent = form.caseStudy;
  for (const key of ["tiers", "layers", "principles"] as const) if (form.architecture[key]?.length) metadata[key] = form.architecture[key];
  const links = form.links.filter((link) => link.label.trim() || link.href.trim()).map((link) => ({ kind: link.kind, label: link.label.trim(), href: link.href.trim() }));
  if (links.length) metadata.links = links;
  return { metadata };
}

export function ProjectEditor({ slug, overview, onSignedOut, onChanged }: { slug: string; overview: Overview; onSignedOut: () => void; onChanged: () => void }) {
  const { data: loaded, error, reload } = useLoad(() => Promise.all([
    api<ProjectDetail>("GET", `/admin/projects/${encodeURIComponent(slug)}`),
    api<Section>("GET", "/admin/sections/disciplines").catch(() => null),
  ]), [slug], onSignedOut);
  const data = loaded?.[0];
  const disciplines = ((loaded?.[1]?.draft ?? loaded?.[1]?.published) as { id: string; label: string }[] | null | undefined) ?? [];
  const [form, setForm] = useState<Form | null>(null);
  const [settings, setSettings] = useState({ visible: false, repositoryUrl: "", liveUrl: "" });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [deleting, setDeleting] = useState<{ busy: boolean; error?: string } | null>(null);
  const [tab, setTab] = useState<TabId>("essentials");

  useEffect(() => {
    if (!data) return;
    setForm(toForm((data.draft ?? data.published ?? { title: slug }) as Record<string, unknown>));
    setSettings({ visible: data.visible, repositoryUrl: data.repositoryUrl ?? "", liveUrl: data.liveUrl ?? "" });
    setDirty(false);
  }, [data, slug]);

  const built = useMemo(() => (form ? toMetadata(form) : {}), [form]);
  const parts = useMemo(() => (built.metadata ? completeness(built.metadata) : null), [built]);
  const fieldErrors = useMemo(() => {
    const result = built.metadata ? ProjectMetadataSchema.safeParse(built.metadata) : null;
    return new Map(result && !result.success ? result.error.issues.map((issue) => [issue.path.join("."), issue.message] as const) : []);
  }, [built]);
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
  useUnsavedGuard(dirty);
  const backup = useUnsavedBackup(`project:${slug}`, form, dirty, form ? data?.version : undefined);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || !form) return <p className="muted">Loading…</p>;

  const update = (patch: Partial<Form>) => { setForm({ ...form, ...patch }); setDirty(true); };
  const ctx: FormContext = { errors: fieldErrors, projects: overview.projects.map((project) => ({ slug: project.slug, title: project.title })), experiences: overview.experiences, disciplines };
  async function save() {
    if (!built.metadata || validation || saving) return;
    setSaving(true); setNotice(null);
    try {
      await api("PUT", `/admin/projects/${encodeURIComponent(slug)}/draft`, { metadata: built.metadata }, { "if-match": String(data!.version) });
      setNotice({ tone: "ok", text: "Draft saved. Publish to put it on the site." });
      backup.clear(); reload(); onChanged();
    } catch (failure) {
      setNotice({ tone: "error", text: failure instanceof ApiError && failure.status === 409 ? `${failure.message} Your edits are still here; copy them before reloading.` : message(failure) });
    } finally { setSaving(false); }
  }
  async function saveSettings() {
    setNotice(null);
    // Settings are saved on their own; the form is not reloaded, so unsaved content edits above stay in place.
    try {
      const saved = await api<{ visible: boolean; repositoryUrl: string | null; liveUrl: string | null }>("PATCH", `/admin/projects/${encodeURIComponent(slug)}`, { visible: settings.visible, repositoryUrl: settings.repositoryUrl.trim() || null, liveUrl: settings.liveUrl.trim() || null });
      setSettings({ visible: saved.visible, repositoryUrl: saved.repositoryUrl ?? "", liveUrl: saved.liveUrl ?? "" });
      setNotice({ tone: "ok", text: dirty ? "Settings saved. Your other changes are not saved yet: use Save draft." : "Settings saved." });
      onChanged();
    }
    catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  async function discard() {
    if (!confirm("Discard your unpublished changes to this project?")) return;
    try { await api("DELETE", `/admin/projects/${encodeURIComponent(slug)}/draft`); backup.clear(); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  async function remove() {
    setDeleting({ busy: true });
    try { await api("DELETE", `/admin/projects/${encodeURIComponent(slug)}`); setDeleting(null); setDirty(false); onChanged(); go("projects"); }
    catch (failure) { setDeleting({ busy: false, error: message(failure) }); }
  }
  async function hideInstead() {
    try {
      await api("PATCH", `/admin/projects/${encodeURIComponent(slug)}`, { visible: false, repositoryUrl: settings.repositoryUrl.trim() || null, liveUrl: settings.liveUrl.trim() || null });
      setSettings({ ...settings, visible: false }); setDeleting(null); onChanged();
      setNotice({ tone: "ok", text: "Hidden. It leaves the site at the next publish; everything is kept, and you can show it again any time." });
    } catch (failure) { setDeleting({ busy: false, error: message(failure) }); }
  }

  // Compare like with like: the published version as this form would save it (e.g. `featured: false` spelled out).
  const published = data.published ? toMetadata(toForm(data.published)).metadata ?? data.published : {};
  const review = data.agentNote && built.metadata ? (
    <ReviewPanel note={data.agentNote} parts={projectParts(published, built.metadata)} published={published} current={built.metadata} dirty={dirty}
      onRevert={(part) => {
        let next = setAt(built.metadata, part.path, at(published, part.path)) as Record<string, unknown>;
        // The case study is all or nothing: reverting its last part to "not there" removes the case study.
        if (part.path[0] === "caseStudyContent" && Object.keys((next.caseStudyContent as Record<string, unknown>) ?? {}).every((key) => key === "projectSlug")) next = setAt(next, ["caseStudyContent"], published.caseStudyContent) as Record<string, unknown>;
        setForm(toForm(next)); setDirty(true);
      }}
      onEdit={(part) => { setTab(part.tab as TabId); document.getElementById("project-tabs")?.scrollIntoView({ block: "start" }); }}
      onDone={async () => { try { await api("DELETE", `/admin/agent-notes/project/${encodeURIComponent(slug)}`); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); } }} />
  ) : null;

  const caseStudyOff = (
    <div className="tab-note">
      <p>This project has no case study yet, so its page shows only the cover.</p>
      <label className="check"><input type="checkbox" checked={false} onChange={() => update({ caseStudy: { projectSlug: slug } })} />This project has a case study</label>
    </div>
  );
  const missing = (id: keyof Completeness) => <EmptyParts parts={parts?.[id]} />;
  const tabs = TABS.map((entry) => (parts && entry.id !== "settings" ? { ...entry, badge: score(parts[entry.id]) } : entry));
  const study = (specs: Parameters<typeof FormFields>[0]["specs"]) => form.caseStudy
    ? <FormFields specs={specs} value={form.caseStudy} path={["caseStudyContent"]} ctx={ctx} onChange={(next) => update({ caseStudy: { ...next, projectSlug: slug } })} />
    : caseStudyOff;

  return (
    <section>
      <PageHeader eyebrow={`/projects/${slug} · ${statusLabel({ published: data.published !== null, hasDraft: data.draft !== null })}`} title={form.title || slug}
        actions={<>
          {data.draft && data.published && <button className="button" onClick={discard}>Discard draft</button>}
          <button className="button button--primary" onClick={save} disabled={saving || validation !== null}>{saving ? "Saving…" : dirty ? "Save draft" : "Saved"}</button>
        </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {validation && <Notice tone="error">{validation}</Notice>}
      <RestoreUnsaved backup={backup.offer} version={data.version} onRestore={(saved) => { setForm(saved); setDirty(true); backup.dismiss(); }} onDiscard={backup.clear} />

      <p className="preview-row">
        {settings.visible
          ? <a className="button" href={`/admin/preview.html?open=${encodeURIComponent(`/projects/${slug}`)}`} target="_blank" rel="noopener">Preview this project ↗</a>
          : <span className="muted">Hidden projects are not in the preview; show it under Links &amp; settings to preview it.</span>}
        {dirty && settings.visible && <span className="muted"> The preview shows saved drafts: save first to see your latest edits.</span>}
      </p>

      {review}
      <div id="project-tabs" />
      <Tabs label="Project parts" tabs={tabs} selected={tab} onSelect={(id) => setTab(id as TabId)}>
        {tab === "essentials" && <>
          {missing("essentials")}
          <Field label="Title" hint="Shown on: the project row and the case-study cover."><input value={form.title} onChange={(event) => update({ title: event.target.value })} /></Field>
          <Field label="Summary" hint="One or two sentences. Shown on: the project row (under the title) and the case-study cover."><textarea rows={3} value={form.summary} onChange={(event) => update({ summary: event.target.value })} /></Field>
          <div className="grid-3">
            <Field label="Category" hint="e.g. Data lineage platform. Shown on: the project row and the case study."><input value={form.category} onChange={(event) => update({ category: event.target.value })} /></Field>
            <Field label="Role" hint="Your role. Shown on: the case-study cover."><input value={form.role} onChange={(event) => update({ role: event.target.value })} /></Field>
            <Field label="Year" hint="Shown on: the project row and the case study."><input value={form.year} onChange={(event) => update({ year: event.target.value })} /></Field>
          </div>
          <Field label="Kicker" hint="The small label above the case-study title, e.g. “Open-source research tool”. Leave empty to use the category."><input value={form.kicker} onChange={(event) => update({ kicker: event.target.value })} /></Field>
          <Field label="Stack" hint="Comma-separated, e.g. TypeScript, NestJS, PostgreSQL. Shown on: the case-study cover."><input value={form.stack} onChange={(event) => update({ stack: event.target.value })} /></Field>
          <FormFields specs={projectFields} value={form} path={[]} ctx={ctx} onChange={(next) => update({ outcome: next.outcome ?? "", result: next.result, media: next.media, demo: next.demo, visual: next.visual, facts: next.facts ?? [], walkthroughChapters: next.walkthroughChapters ?? [], screens: next.screens ?? [], photos: next.photos ?? [] })} />
          <FormField spec={{ kind: "refs", key: "disciplines", label: "Disciplines", source: "disciplines", hint: "Shown on: About → “How I engineer”, the rows this project appears in." }} value={form.disciplines} path={["disciplines"]} ctx={ctx} onChange={(next) => update({ disciplines: next ?? [] })} />
          <FormField spec={{ kind: "highlights", key: "highlights", label: "Highlights", hint: "Short proof points, e.g. “230+ automated tests”. Give one an evidence level and a discipline to fill its mark in About → “How I engineer”." }} value={form.highlights} path={["highlights"]} ctx={ctx} onChange={(next) => update({ highlights: next })} />
          <details className="panel">
            <summary>Not shown on the current site</summary>
            <label className="check"><input type="checkbox" aria-label="Featured in home hero" checked={form.featured} onChange={(event) => update({ featured: event.target.checked })} />Show in the home hero (used by the redesign's home layout only)</label>
          </details>
        </>}

        {tab === "story" && (form.caseStudy ? <>
          {missing("story")}
          <label className="check"><input type="checkbox" checked onChange={() => update({ caseStudy: undefined })} />This project has a case study</label>
          {study(storyFields)}
        </> : caseStudyOff)}

        {tab === "architecture" && <>
          {missing("architecture")}
          <FormFields specs={architectureFields} value={form.architecture} path={[]} ctx={ctx} onChange={(next) => update({ architecture: next as Form["architecture"] })} />
          {study(architectureStoryFields)}
        </>}

        {tab === "decisions" && <>
          {missing("decisions")}
          {study(decisionFields)}
          <FormFields specs={principleFields} value={form.architecture} path={[]} ctx={ctx} onChange={(next) => update({ architecture: next as Form["architecture"] })} />
        </>}

        {tab === "learnings" && <>{form.caseStudy && missing("learnings")}{study(learningFields)}</>}

        {tab === "settings" && <>
          <fieldset className="panel">
            <legend>Project links</legend>
            <p className="field-hint">Shown on: the case-study cover (unless the case study has links of its own).</p>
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
          {form.caseStudy && <FormFields specs={caseStudyLinkFields} value={form.caseStudy} path={["caseStudyContent"]} ctx={ctx} onChange={(next) => update({ caseStudy: { ...next, projectSlug: slug } })} />}

          <fieldset className="panel">
            <legend>On the site</legend>
            <label className="toggle"><input type="checkbox" checked={settings.visible} onChange={(event) => setSettings({ ...settings, visible: event.target.checked })} /> Shown on site</label>
            <div className="grid-2">
              <Field label="Repository URL" hint="Optional link; nothing is read from it."><input value={settings.repositoryUrl} onChange={(event) => setSettings({ ...settings, repositoryUrl: event.target.value })} /></Field>
              <Field label="Live URL"><input value={settings.liveUrl} onChange={(event) => setSettings({ ...settings, liveUrl: event.target.value })} /></Field>
            </div>
            <div className="panel-actions"><button className="button" onClick={saveSettings}>Save visibility and links</button><button className="button button--danger" onClick={() => setDeleting({ busy: false })}>Delete project</button></div>
          </fieldset>

          <details className="panel">
            <summary>Advanced (JSON)</summary>
            <p className="muted">Rarely needed: older fields such as the narrative. Checked against the same rules the site uses as you type.</p>
            <textarea className="code" rows={18} spellCheck={false} aria-label="Advanced settings as JSON" value={form.advanced} onChange={(event) => update({ advanced: event.target.value })} />
          </details>
        </>}
      </Tabs>

      <ConfirmDialog open={deleting !== null} title={`Delete “${form.title || slug}”?`} confirmLabel="Delete project" busy={deleting?.busy} onConfirm={() => void remove()} onCancel={() => setDeleting(null)}
        actions={settings.visible ? <button type="button" className="button" onClick={() => void hideInstead()}>Hide instead</button> : undefined}>
        <p>Its text, case study and links are removed from the dashboard now, and the project leaves the site at the next publish. This cannot be undone.</p>
        <p className="muted">Hiding keeps everything and only takes it off the site.</p>
        {deleting?.error && <Notice tone="error">{deleting.error}</Notice>}
      </ConfirmDialog>
    </section>
  );
}
