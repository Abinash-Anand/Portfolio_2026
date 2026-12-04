import { useEffect, useMemo, useState, type FormEvent } from "react";
import { EventSchema } from "../src/schema/content.ts";
import { api, type EventDetail, type Overview, type Section } from "./api";
import { Field, Notice, PageHeader, go, message, useLoad } from "./ui";

const KINDS = ["hackathon", "talk", "competition", "workshop", "other"] as const;
const EVIDENCE = ["verified", "author_reported", "prototype"] as const;
type EventValue = Record<string, unknown>;
const today = () => new Date().toISOString().slice(0, 10);
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const stringValue = (value: unknown) => typeof value === "string" ? value : "";

export function EventsPage({ overview, onChanged }: { overview: Overview; onChanged: () => void }) {
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("hackathon");
  const [start, setStart] = useState(today());
  const [error, setError] = useState<string | null>(null);

  async function create(event: FormEvent) {
    event.preventDefault(); setError(null);
    try {
      await api("POST", "/admin/events", { slug: slug.trim(), kind, title: title.trim(), start, links: [] });
      onChanged(); go(`events/${encodeURIComponent(slug.trim())}`);
    } catch (failure) { setError(message(failure)); }
  }

  return <section>
    <PageHeader eyebrow="Content" title="Events" actions={<button className="button" onClick={() => setCreating((value) => !value)}>{creating ? "Cancel" : "Add event"}</button>} />
    {error && <Notice tone="error">{error}</Notice>}
    {creating && <form className="inline-form" onSubmit={create}>
      <Field label="Title"><input required value={title} onChange={(event) => { setTitle(event.target.value); if (!slug || slug === slugify(title)) setSlug(slugify(event.target.value)); }} /></Field>
      <Field label="Slug" hint="Used in the event URL. It cannot change later."><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={(event) => setSlug(event.target.value)} /></Field>
      <Field label="Kind"><select value={kind} onChange={(event) => setKind(event.target.value as (typeof KINDS)[number])}>{KINDS.map((item) => <option key={item}>{item}</option>)}</select></Field>
      <Field label="Start date"><input type="date" required value={start} onChange={(event) => setStart(event.target.value)} /></Field>
      <button className="button button--primary">Create draft</button>
    </form>}
    <ol className="rows">
      {overview.events.map((event) => <li className="row" key={event.slug}>
        <a className="row-title" href={`#/events/${encodeURIComponent(event.slug)}`}>{event.title}<small>{event.kind} · {event.start} · {event.slug}</small></a>
        <span className={`status status--${event.hasDraft ? "draft" : "live"}`}>{event.hasDraft ? "Unpublished changes" : "Published"}</span>
      </li>)}
      {overview.events.length === 0 && <li className="row muted">No events yet. Add your first event.</li>}
    </ol>
    <p className="muted">Events are private drafts until you publish the site.</p>
  </section>;
}

export function EventEditor({ slug, overview, onSignedOut, onChanged }: { slug: string; overview: Overview; onSignedOut: () => void; onChanged: () => void }) {
  const { data, error, reload } = useLoad(() => api<EventDetail>("GET", `/admin/events/${encodeURIComponent(slug)}`), [slug], onSignedOut);
  const disciplineData = useLoad(() => api<Section>("GET", "/admin/sections/disciplines"), [], onSignedOut);
  const [value, setValue] = useState<EventValue | null>(null);
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  useEffect(() => {
    if (!data) return;
    setValue(structuredClone((data.draft ?? data.published) as EventValue)); setLoadedSlug(data.slug); setDirty(false);
  }, [data]);
  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#/"]');
      if (dirty && link && !confirm("You have unsaved changes. Leave this event and discard them?")) { event.preventDefault(); event.stopPropagation(); }
    };
    addEventListener("beforeunload", onLeave); document.addEventListener("click", onClick, true);
    return () => { removeEventListener("beforeunload", onLeave); document.removeEventListener("click", onClick, true); };
  }, [dirty]);
  const validation = useMemo(() => value ? EventSchema.safeParse(value) : null, [value]);
  const errors = useMemo(() => {
    const result: Record<string, string> = {};
    if (validation && !validation.success) for (const issue of validation.error.issues) {
      const path = issue.path.map(String).join("."); if (path && !result[path]) result[path] = issue.message;
    }
    return result;
  }, [validation]);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || data.slug !== slug || loadedSlug !== slug || !value) return <p className="muted">Loading…</p>;
  const disciplineValue = (disciplineData.data?.draft ?? disciplineData.data?.published ?? []) as { id: string; label: string }[];
  const outcome = value.outcome && typeof value.outcome === "object" ? value.outcome as { text?: string; evidence?: string } : null;
  const fieldError = (key: string) => errors[key] && <span className="error-text" role="alert">{errors[key]}</span>;
  const change = (update: (current: EventValue) => EventValue) => {
    setValue((current) => update(current!)); setDirty(true); setNotice(null);
  };
  const setText = (key: string, next: string, optional = false) => {
    change((current) => { const copy = { ...current }; if (optional && !next.trim()) delete copy[key]; else copy[key] = next; return copy; });
  };
  const setOptionalText = (key: string, next: string) => setText(key, next, true);
  async function save() {
    if (!validation?.success || busy) return;
    setBusy(true); setNotice(null);
    try {
      await api("PUT", `/admin/events/${encodeURIComponent(slug)}/draft`, { content: value }, { "if-match": String(data!.version) });
      setNotice({ tone: "ok", text: "Draft saved. Publish to put it on the site." }); reload(); onChanged();
    } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
    finally { setBusy(false); }
  }
  async function discard() {
    if (!confirm("Discard this event draft?")) return;
    try { await api("DELETE", `/admin/events/${encodeURIComponent(slug)}/draft`); onChanged(); go("events"); }
    catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  async function remove() {
    if (!confirm(`Delete the event “${stringValue(value!.title)}”?`)) return;
    try { await api("DELETE", `/admin/events/${encodeURIComponent(slug)}`); onChanged(); go("events"); }
    catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  const links = Array.isArray(value.links) ? value.links as { label: string; href: string }[] : [];
  const disciplines = Array.isArray(value.disciplines) ? value.disciplines as string[] : [];

  return <section>
    <PageHeader eyebrow={`Events · ${data.published ? (data.draft ? "Unpublished changes" : "Published") : "Not published"}`} title={stringValue(value.title) || slug} actions={<>
      {data.draft && data.published && <button className="button" onClick={discard}>Discard draft</button>}
      {!data.published && <button className="button button--danger" onClick={remove}>Delete event</button>}
      <button className="button button--primary" disabled={busy || !validation?.success} onClick={save}>{busy ? "Saving…" : dirty ? "Save draft" : "Saved"}</button>
    </>} />
    {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
    {validation && !validation.success && <Notice tone="error">{`Event needs attention: ${validation.error.issues[0]?.message ?? "check the marked fields"}`}</Notice>}
    <fieldset className="panel"><legend>Event details</legend>
      <Field label="Slug" hint="Event URLs use this slug and it cannot change."><input value={slug} disabled /></Field>
      <Field label="Title">{fieldError("title")}<input value={stringValue(value.title)} onChange={(event) => setText("title", event.target.value)} /></Field>
      <div className="grid-2">
        <Field label="Kind">{fieldError("kind")}<select value={stringValue(value.kind)} onChange={(event) => setText("kind", event.target.value)}>{KINDS.map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Organizer"><input value={stringValue(value.organizer)} onChange={(event) => setOptionalText("organizer", event.target.value)} /></Field>
        <Field label="Start date">{fieldError("start")}<input type="date" value={stringValue(value.start)} onChange={(event) => setText("start", event.target.value)} /></Field>
        <Field label="End date">{fieldError("end")}<input type="date" value={stringValue(value.end)} onChange={(event) => setOptionalText("end", event.target.value)} /></Field>
        <Field label="Location"><input value={stringValue(value.location)} onChange={(event) => setOptionalText("location", event.target.value)} /></Field>
        <Field label="Role"><input value={stringValue(value.role)} onChange={(event) => setOptionalText("role", event.target.value)} /></Field>
      </div>
      <Field label="What you built"><textarea rows={3} value={stringValue(value.built)} onChange={(event) => setOptionalText("built", event.target.value)} /></Field>
      <div className="grid-2">
        <Field label="Related project"><select value={stringValue(value.project)} onChange={(event) => setOptionalText("project", event.target.value)}><option value="">None</option>{overview.projects.map((project) => <option key={project.slug} value={project.slug}>{project.title}</option>)}</select></Field>
        <Field label="Disciplines"><select multiple size={Math.min(5, Math.max(3, disciplineValue.length))} aria-label="Disciplines" value={disciplines} onChange={(event) => { const selected = [...event.currentTarget.selectedOptions].map((option) => option.value); change((current) => ({ ...current, disciplines: selected })); }}>{disciplineValue.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></Field>
      </div>
      <Field label="Outcome"><textarea rows={3} value={outcome?.text ?? ""} onChange={(event) => { const text = event.target.value; change((current) => { const copy = { ...current }; if (text.trim()) copy.outcome = { text, evidence: outcome?.evidence ?? "author_reported" }; else delete copy.outcome; return copy; }); }} />{fieldError("outcome.text")}</Field>
      {outcome && <Field label="Outcome evidence"><select value={outcome.evidence ?? "author_reported"} onChange={(event) => change((current) => ({ ...current, outcome: { ...outcome, evidence: event.target.value } }))}>{EVIDENCE.map((item) => <option key={item} value={item}>{item === "author_reported" ? "Self-reported" : item}</option>)}</select></Field>}
    </fieldset>
    <fieldset className="panel"><legend>Links</legend>
      {links.map((link, index) => <div className="event-link-row" key={index}>
        <input aria-label={`Event link ${index + 1} label`} placeholder="Label" value={link.label} onChange={(event) => change((current) => ({ ...current, links: links.map((item, position) => position === index ? { ...item, label: event.target.value } : item) }))} />
        <input aria-label={`Event link ${index + 1} URL`} placeholder="https://…" value={link.href} onChange={(event) => change((current) => ({ ...current, links: links.map((item, position) => position === index ? { ...item, href: event.target.value } : item) }))} />
        <button type="button" className="icon" aria-label={`Remove event link ${index + 1}`} onClick={() => change((current) => ({ ...current, links: links.filter((_, position) => position !== index) }))}>×</button>
      </div>)}
      {fieldError("links")}<button type="button" className="link" onClick={() => change((current) => ({ ...current, links: [...links, { label: "", href: "" }] }))}>Add link</button>
    </fieldset>
  </section>;
}
