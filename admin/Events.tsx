import { useEffect, useMemo, useState } from "react";
import { EventSchema } from "../src/schema/content.ts";
import { api, ApiError, type AgentDraft, type AgentNote, type Overview, type Section } from "./api";
import { AgentBadge, ConfirmDialog, EmptyParts, Field, Notice, PageHeader, RestoreUnsaved, Tabs, go, message, useLoad, useUnsavedBackup, useUnsavedGuard } from "./ui";
import { FormFields, type FormContext } from "./forms/FormFields";
import { eventEssentialFields, eventKinds, eventLinkFields, eventMomentFields, eventStoryFields } from "./forms/content";
import { eventCompleteness, score } from "./completeness";
import { ReviewPanel, at, setAt, type Part } from "./Review";
import { humanize } from "./forms/spec.ts";
import { statusLabel } from "./Projects";

// Events (Field log): list newest first, create, edit as a form, discard, delete. Nothing reaches the site before Publish.

type EventSummary = { slug: string; title: string; kind: string; start: string; published: boolean; hasDraft: boolean; version: number; agentDraft?: AgentDraft };
type EventDetail = { slug: string; published: Record<string, unknown> | null; draft: Record<string, unknown> | null; version: number; agentNote?: AgentNote };

type TabId = "essentials" | "story" | "moments" | "links";
const TABS: readonly { id: TabId; title: string }[] = [{ id: "essentials", title: "Essentials" }, { id: "story", title: "Story" }, { id: "moments", title: "Moments" }, { id: "links", title: "Links & related project" }];
const SPECS = { essentials: eventEssentialFields, story: eventStoryFields, moments: eventMomentFields, links: eventLinkFields } as const;
/** The tab that holds the field at an error path, so a tab can say it needs attention. */
const tabOf = (path: string) => (Object.keys(SPECS) as TabId[]).find((id) => SPECS[id].some((spec) => spec.key === path.split(".")[0]));

/** Every top-level part of an event, for the review (D2.2). */
function eventParts(...values: (Record<string, unknown> | null)[]): Part[] {
  const keys = [...new Set(values.flatMap((value) => Object.keys(value ?? {})))].filter((key) => key !== "slug");
  return keys.map((key) => {
    const spec = Object.values(SPECS).flat().find((entry) => entry.key === key);
    return { id: key, path: [key], label: spec?.label ?? humanize(key), tab: tabOf(key) ?? "essentials" };
  });
}

const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export function EventsPage({ onSignedOut }: { onSignedOut: () => void }) {
  const { data, error, reload } = useLoad(() => api<EventSummary[]>("GET", "/admin/events"), [], onSignedOut);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ title: "", slug: "", kind: "hackathon", start: "" });
  const [touchedSlug, setTouchedSlug] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <p className="muted">Loading…</p>;
  const events = [...data].sort((first, second) => (first.start < second.start ? 1 : -1));

  async function create() {
    setNotice(null);
    try {
      await api("POST", "/admin/events", { slug: draft.slug, title: draft.title.trim(), kind: draft.kind, start: draft.start });
      go(`events/${draft.slug}`);
    } catch (failure) { setNotice(message(failure)); reload(); }
  }

  return (
    <section>
      <PageHeader eyebrow="Content" title="Events" actions={<button className="button button--primary" onClick={() => setCreating(true)}>New event</button>} />
      {creating && (
        <form className="panel inline-form" onSubmit={(event) => { event.preventDefault(); void create(); }}>
          <Field label="Title"><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value, slug: touchedSlug ? draft.slug : slugify(event.target.value) })} required /></Field>
          <Field label="Address" hint="Used in the dashboard; lowercase words joined by hyphens."><input value={draft.slug} onChange={(event) => { setTouchedSlug(true); setDraft({ ...draft, slug: event.target.value }); }} required /></Field>
          <Field label="Kind"><select value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value })}>{eventKinds.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
          <Field label="Start date"><input type="date" value={draft.start} onChange={(event) => setDraft({ ...draft, start: event.target.value })} required /></Field>
          <div className="panel-actions"><button className="button button--primary" type="submit">Create draft</button><button className="button" type="button" onClick={() => setCreating(false)}>Cancel</button></div>
          {notice && <Notice tone="error">{notice}</Notice>}
        </form>
      )}
      {events.length === 0 && !creating && <p className="muted">No events yet. Add your first hackathon, talk or competition.</p>}
      <ol className="rows">
        {events.map((event) => (
          <li key={event.slug} className="row">
            <a className="row-title" href={`#/events/${encodeURIComponent(event.slug)}`}>{event.title}<small>{`${event.start} · ${eventKinds.find(([kind]) => kind === event.kind)?.[1] ?? event.kind}`}</small><AgentBadge draft={event.agentDraft} /></a>
            <span className={`status status--${event.hasDraft ? "draft" : "live"}`}>{statusLabel(event)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function EventEditor({ slug, overview, onSignedOut, onChanged }: { slug: string; overview: Overview; onSignedOut: () => void; onChanged: () => void }) {
  const { data, error, reload } = useLoad(() => Promise.all([
    api<EventDetail>("GET", `/admin/events/${encodeURIComponent(slug)}`),
    api<Section>("GET", "/admin/sections/disciplines").catch(() => null),
  ]), [slug], onSignedOut);
  const [value, setValue] = useState<Record<string, unknown> | null>(null);
  const [dirty, setDirty] = useState(false);
  const [deleting, setDeleting] = useState<{ busy: boolean; error?: string } | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [tab, setTab] = useState<TabId>("essentials");
  const parts = useMemo(() => (value ? eventCompleteness(value) : null), [value]);
  useEffect(() => { if (data) { setValue(data[0].draft ?? data[0].published); setDirty(false); } }, [data]);
  useUnsavedGuard(dirty);
  const backup = useUnsavedBackup(`event:${slug}`, value, dirty, value ? data?.[0].version : undefined);
  const errors = useMemo(() => {
    const result = value ? EventSchema.safeParse(value) : null;
    return new Map(result && !result.success ? result.error.issues.map((issue) => [issue.path.join("."), issue.message] as const) : []);
  }, [value]);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || !value) return <p className="muted">Loading…</p>;
  const [event, disciplines] = data;
  const ctx: FormContext = {
    errors,
    projects: overview.projects.map((project) => ({ slug: project.slug, title: project.title })),
    experiences: overview.experiences,
    disciplines: ((disciplines?.draft ?? disciplines?.published) as { id: string; label: string }[] | null) ?? [],
  };

  async function save() {
    setNotice(null);
    try {
      await api("PUT", `/admin/events/${encodeURIComponent(slug)}/draft`, { content: value }, { "if-match": String(event.version) });
      setDirty(false);
      setNotice({ tone: "ok", text: "Draft saved. Publish to put it on the site." });
      backup.clear(); reload(); onChanged();
    } catch (failure) {
      setNotice({ tone: "error", text: failure instanceof ApiError && failure.status === 409 && /changed since/.test(failure.message) ? "This changed in another tab. Reload to see the latest version." : message(failure) });
    }
  }
  async function discard() {
    if (!confirm("Discard your unpublished changes to this event?")) return;
    try { await api("DELETE", `/admin/events/${encodeURIComponent(slug)}/draft`); backup.clear(); onChanged(); if (event.published) reload(); else go("events"); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  async function remove() {
    setDeleting({ busy: true });
    try { await api("DELETE", `/admin/events/${encodeURIComponent(slug)}`); setDeleting(null); setDirty(false); onChanged(); go("events"); }
    catch (failure) { setDeleting({ busy: false, error: message(failure) }); }
  }

  return (
    <section>
      <PageHeader eyebrow={`Event · ${statusLabel({ published: event.published !== null, hasDraft: event.draft !== null })}`} title={String(value.title || slug)} actions={<>
        {event.draft !== null && <button className="button" onClick={discard}>Discard draft</button>}
        <button className="button button--primary" onClick={save} disabled={errors.size > 0}>Save draft</button>
      </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {errors.size > 0 && <Notice tone="error">{`${errors.size === 1 ? "One field needs" : `${errors.size} fields need`} attention before saving.`}</Notice>}
      {dirty && <p className="muted" role="status">Unsaved changes</p>}
      <RestoreUnsaved backup={backup.offer} version={event.version} onRestore={(saved) => { setValue(saved); setDirty(true); backup.dismiss(); }} onDiscard={backup.clear} />
      {event.agentNote && (
        <ReviewPanel note={event.agentNote} parts={eventParts(event.published, value)} published={event.published ?? {}} current={value} dirty={dirty}
          onRevert={(part) => { setValue(setAt(value, part.path, at(event.published ?? {}, part.path)) as Record<string, unknown>); setDirty(true); }}
          onEdit={(part) => setTab(part.tab as TabId)}
          onDone={async () => { try { await api("DELETE", `/admin/agent-notes/event/${encodeURIComponent(slug)}`); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); } }} />
      )}
      <p className="preview-row">
        <a className="button" href={`/admin/preview.html?open=${encodeURIComponent(`/events/${slug}`)}`} target="_blank" rel="noopener">Preview this event ↗</a>
        {dirty && <span className="muted">The preview shows saved drafts: save first to see your latest edits.</span>}
      </p>
      <Tabs label="Event parts" tabs={TABS.map((entry) => ([...errors.keys()].some((path) => tabOf(path) === entry.id) ? { ...entry, badge: "needs attention" } : parts && entry.id !== "links" ? { ...entry, badge: score(parts[entry.id]) } : entry))} selected={tab} onSelect={(id) => setTab(id as TabId)}>
        {tab !== "links" && <EmptyParts parts={parts?.[tab]} />}
        <form className="form" onSubmit={(submit) => { submit.preventDefault(); void save(); }}>
          <FormFields specs={SPECS[tab]} value={value} path={[]} ctx={ctx} onChange={(next) => { setValue(next); setDirty(true); setNotice(null); }} />
        </form>
        {tab === "links" && <div className="panel-actions"><button className="button button--danger" onClick={() => setDeleting({ busy: false })}>Delete event</button></div>}
      </Tabs>
      <ConfirmDialog open={deleting !== null} title={`Delete “${String(value.title || slug)}”?`} confirmLabel="Delete event" busy={deleting?.busy} onConfirm={() => void remove()} onCancel={() => setDeleting(null)}>
        <p>It is removed from the dashboard now and leaves the site at the next publish. This cannot be undone.</p>
        {deleting?.error && <Notice tone="error">{deleting.error}</Notice>}
      </ConfirmDialog>
    </section>
  );
}
