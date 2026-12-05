import { useEffect, useState } from "react";
import { api, ApiError } from "./api";
import { Notice, PageHeader, message, useLoad } from "./ui";
import { humanize } from "./forms/spec";

// Pages: the order of each page's sections and whether each is shown (lowLevelArchitecture.md §12.4). Adding new kinds
// of sections stays a code change; this screen only reorders and hides what exists.

type Node = { id: string; type: string; hidden?: boolean; children?: Node[]; [key: string]: unknown };
type Page = { version: 1; id: string; children: Node[] };
type DocumentSummary = { key: string; customized: boolean; hasDraft: boolean };
type DocumentView = { key: string; published: Page; draft: Page | null; customized: boolean; version: number };

const PAGE_NAMES: Record<string, string> = { home: "Home", projects: "Projects", experience: "Experience", about: "About", contact: "Contact", events: "Events", "not-found": "Page not found" };
const pageName = (id: string) => PAGE_NAMES[id] ?? humanize(id);

export function PagesList({ onSignedOut }: { onSignedOut: () => void }) {
  const { data, error } = useLoad(() => api<DocumentSummary[]>("GET", "/admin/documents"), [], onSignedOut);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <p className="muted">Loading…</p>;
  const pages = data.filter((entry) => entry.key.startsWith("page:"));
  return (
    <section>
      <PageHeader eyebrow="Structure" title="Pages" />
      <p className="muted">Choose the order of each page's sections and which ones are shown.</p>
      <ol className="rows">
        {pages.map((page) => (
          <li key={page.key} className="row">
            <a className="row-title" href={`#/pages/${page.key.slice(5)}`}>{pageName(page.key.slice(5))}</a>
            <span className={`status status--${page.hasDraft ? "draft" : "live"}`}>{page.hasDraft ? "Unpublished changes" : page.customized ? "Published" : "Repository default"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function PageEditor({ id, onSignedOut, onChanged }: { id: string; onSignedOut: () => void; onChanged: () => void }) {
  const key = `page:${id}`;
  const { data, error, reload } = useLoad(() => api<DocumentView>("GET", `/admin/documents/${key}`), [key], onSignedOut);
  const [page, setPage] = useState<Page | null>(null);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  useEffect(() => { if (data) { setPage(structuredClone(data.draft ?? data.published)); setDirty(false); } }, [data]);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || !page) return <p className="muted">Loading…</p>;

  const sections = page.children;
  const update = (children: Node[]) => { setPage({ ...page, children }); setDirty(true); setNotice(null); };
  const move = (from: number, to: number) => { const next = [...sections]; const [node] = next.splice(from, 1); next.splice(to, 0, node!); update(next); };
  const toggle = (index: number, shown: boolean) => update(sections.map((node, position) => {
    if (position !== index) return node;
    const { hidden: _hidden, ...rest } = node;
    return shown ? rest as Node : { ...rest, hidden: true };
  }));

  async function save() {
    setNotice(null);
    try {
      await api("PUT", `/admin/documents/${key}`, { content: page }, { "if-match": String(data!.version) });
      setDirty(false);
      setNotice({ tone: "ok", text: "Draft saved. Preview shows it; Publish puts it on the site." });
      reload(); onChanged();
    } catch (failure) {
      setNotice({ tone: "error", text: failure instanceof ApiError && failure.status === 409 && /changed since/.test(failure.message) ? "This changed in another tab. Reload to see the latest version." : message(failure) });
    }
  }
  async function reset() {
    if (!confirm("Reset this page to what is published?")) return;
    try { await api("DELETE", `/admin/documents/${key}/draft`); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }

  return (
    <section>
      <PageHeader eyebrow="Pages" title={pageName(id)} actions={<>
        {data.draft && <button className="button" onClick={reset}>Reset to published</button>}
        <button className="button button--primary" onClick={save} disabled={!dirty}>Save draft</button>
      </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {dirty && <p className="muted" role="status">Unsaved changes</p>}
      <ol className="page-sections" aria-label={`Sections of ${pageName(id)}`}>
        {sections.map((node, index) => {
          const name = humanize(node.id);
          return (
            <li key={node.id} data-hidden={node.hidden ? "" : undefined}>
              <span className="section-name">{name}<small>{humanize(node.type)}</small></span>
              <label className="check"><input type="checkbox" checked={!node.hidden} onChange={(event) => toggle(index, event.target.checked)} />Shown</label>
              <button type="button" className="button button--small" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label={`Move up: ${name}`}>Move up</button>
              <button type="button" className="button button--small" onClick={() => move(index, index + 1)} disabled={index === sections.length - 1} aria-label={`Move down: ${name}`}>Move down</button>
            </li>
          );
        })}
      </ol>
      <p><a className="button" href="/admin/preview.html" target="_blank" rel="noopener">Preview the site with saved drafts ↗</a></p>
    </section>
  );
}
