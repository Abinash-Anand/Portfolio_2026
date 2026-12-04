import { useEffect, useMemo, useState } from "react";
import { PageSchema, type Page } from "../src/schema/site.ts";
import type { SchemaNode } from "../src/schema/node.ts";
import { api, type Overview, type SiteDocument } from "./api";
import { Notice, PageHeader, message, useLoad, useUnsavedGuard } from "./ui";

function title(id: string): string {
  return id.split("-").map((part) => part[0]!.toUpperCase() + part.slice(1)).join(" ");
}

export function PagesPage({ overview }: { overview: Overview }) {
  const pages = overview.documents.filter((document) => document.key.startsWith("pages:"));
  return (
    <section>
      <PageHeader eyebrow="Site" title="Pages" />
      <p className="muted">Reorder or hide the top-level sections on each page. New component types still require a code change.</p>
      <ol className="rows">
        {pages.map((page) => {
          const id = page.key.slice("pages:".length);
          return <li key={page.key} className="row">
            <a className="row-title" href={`#/pages/${id}`}>{title(id)}<small>{page.key}</small></a>
            <span className={`status status--${page.hasDraft ? "draft" : "live"}`}>{page.hasDraft ? "Unpublished changes" : "Published"}</span>
          </li>;
        })}
      </ol>
    </section>
  );
}

export function PageEditor({ pageId, onSignedOut, onChanged }: { pageId: string; onSignedOut: () => void; onChanged: () => void }) {
  const { data, error, reload } = useLoad(() => api<SiteDocument>("GET", `/admin/documents/pages/${pageId}`), [pageId], onSignedOut);
  const [value, setValue] = useState<Page | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  useUnsavedGuard(dirty);

  useEffect(() => {
    if (!data || data.key !== `pages:${pageId}`) return;
    const parsed = PageSchema.safeParse(data.draft ?? data.published);
    if (!parsed.success) { setValue(null); setLoadError(`This page is invalid: ${parsed.error.issues[0]?.message ?? "check its structure"}`); return; }
    setLoadError(null); setValue(parsed.data); setDirty(false);
  }, [data, pageId]);

  const validation = useMemo(() => value ? PageSchema.safeParse(value) : null, [value]);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (loadError) return <Notice tone="error">{loadError}</Notice>;
  if (!data || data.key !== `pages:${pageId}` || !value || !validation) return <p className="muted">Loading page sections…</p>;
  const documentData = data;
  const pageValue = value;
  const pageValidation = validation;
  const validationMessage = pageValidation.success ? null : `Page needs attention: ${pageValidation.error.issues[0]?.path.join(".") || "page"} — ${pageValidation.error.issues[0]?.message ?? "check the value"}`;
  const visibleCount = pageValue.children.filter((node) => !node.hidden).length;

  function updateChildren(children: SchemaNode[]) {
    setValue((current) => current ? { ...current, children } : current);
    setDirty(true); setNotice(null);
  }

  function move(index: number, offset: -1 | 1) {
    const destination = index + offset;
    if (destination < 0 || destination >= pageValue.children.length) return;
    const children = [...pageValue.children];
    [children[index], children[destination]] = [children[destination]!, children[index]!];
    updateChildren(children);
  }

  function setShown(index: number, shown: boolean) {
    const children = [...pageValue.children];
    const node = { ...children[index]! };
    if (!shown && visibleCount <= 1) return;
    if (shown) delete node.hidden;
    else node.hidden = true;
    children[index] = node;
    updateChildren(children);
  }

  async function save() {
    if (!pageValidation.success) return;
    setNotice(null);
    try {
      await api("PUT", `/admin/documents/pages/${pageId}`, { content: pageValidation.data }, { "if-match": String(documentData.version) });
      setNotice({ tone: "ok", text: "Page draft saved. Preview it, then publish to put it on the site." });
      reload(); onChanged();
    } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }

  async function discard() {
    if (!confirm("Discard your unpublished changes to this page?")) return;
    try { await api("DELETE", `/admin/documents/pages/${pageId}/draft`); reload(); onChanged(); setNotice({ tone: "ok", text: "Page draft discarded." }); }
    catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }

  return (
    <section>
      <PageHeader eyebrow="Page sections" title={title(pageId)} actions={<>
        {documentData.draft !== null && <button className="button" onClick={discard}>Discard draft</button>}
        <a className="button" href="/admin/preview.html" target="_blank" rel="noopener">Preview saved drafts ↗</a>
        <button className="button button--primary" onClick={save} disabled={!dirty || !pageValidation.success}>Save draft</button>
      </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {validationMessage && <Notice tone="error">{validationMessage}</Notice>}
      <p className="muted">Move sections into the order visitors see them. Hide keeps a section in the page document so you can show it again later. At least one section must remain visible.</p>
      <ol className="rows" aria-label={`${title(pageId)} page sections`}>
        {pageValue.children.map((node, index) => {
          const label = `${title(node.id)} section`;
          return <li key={node.id} className="row page-node-row">
            <span className="row-title">{label}<small>{node.type}</small></span>
            <div className="row-actions">
              <button className="button" type="button" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
              <button className="button" type="button" aria-label={`Move ${label} down`} disabled={index === pageValue.children.length - 1} onClick={() => move(index, 1)}>↓</button>
            </div>
            <label className="toggle"><input type="checkbox" aria-label={`Show ${label}`} checked={!node.hidden} disabled={!node.hidden && visibleCount <= 1} onChange={(event) => setShown(index, event.currentTarget.checked)} /> Show section</label>
          </li>;
        })}
      </ol>
    </section>
  );
}
