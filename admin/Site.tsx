import { useEffect, useState } from "react";
import { api, type Overview, type Section } from "./api";
import { Notice, PageHeader, message, useLoad } from "./ui";

const LABELS: Record<string, string> = {
  person: "Person & hero", navigation: "Navigation", hero: "Hero details", sections: "Section headings", projectDetail: "Case-study labels",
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

export function SectionEditor({ sectionKey, onSignedOut, onChanged }: { sectionKey: string; onSignedOut: () => void; onChanged: () => void }) {
  const { data, error, reload } = useLoad(() => api<Section>("GET", `/admin/sections/${sectionKey}`), [sectionKey], onSignedOut);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  useEffect(() => { if (data) setText(JSON.stringify(data.draft ?? data.published, null, 2)); }, [data]);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <p className="muted">Loading…</p>;

  let parseError: string | null = null;
  try { JSON.parse(text); } catch (failure) { parseError = `Not valid JSON: ${message(failure)}`; }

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
      <PageHeader eyebrow="Site content" title={LABELS[sectionKey] ?? sectionKey} actions={<>
        {data.draft !== null && <button className="button" onClick={discard}>Discard draft</button>}
        <button className="button button--primary" onClick={save} disabled={parseError !== null}>Save draft</button>
      </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {parseError && <Notice tone="error">{parseError}</Notice>}
      <p className="muted">Saving checks the whole site against the same rules the public build uses, so a draft that would break the site is refused with the exact field.</p>
      <textarea className="code code--tall" spellCheck={false} value={text} onChange={(event) => setText(event.target.value)} aria-label={`${sectionKey} JSON`} />
    </section>
  );
}
