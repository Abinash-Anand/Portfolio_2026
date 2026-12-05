import { useEffect, useMemo, useState } from "react";
import { ThemeSchema } from "../src/schema/theme.ts";
import { api, ApiError } from "./api";
import { Notice, PageHeader, message, useLoad } from "./ui";
import { contrastPairs, contrastRatio } from "./forms/contrast";

// Design: the site's design tokens (lowLevelArchitecture.md §12.4). Every value is checked against the same grammar
// the site uses, so nothing but a colour, length or duration can be saved. Changes reach the site only on Publish.

type Theme = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type DocumentView = { key: string; published: Theme; draft: Theme | null; customized: boolean; version: number };
type Group = { title: string; path: readonly string[]; hint: string; kind: "color" | "value" };

const GROUPS: readonly Group[] = [
  { title: "Colours", path: ["color"], hint: "Hex (#111111) or rgb()/rgba().", kind: "color" },
  { title: "Type sizes", path: ["text"], hint: "A length (16px, 1rem) or clamp(min, fluid, max).", kind: "value" },
  { title: "Spacing", path: ["space"], hint: "A length such as 24px.", kind: "value" },
  { title: "Shadows", path: ["shadow"], hint: "Approved token shapes only; colours reference theme tokens.", kind: "value" },
  { title: "Motion durations", path: ["motion", "duration"], hint: "Milliseconds, e.g. 350ms.", kind: "value" },
  { title: "Motion easing", path: ["motion", "ease"], hint: "A CSS easing, e.g. cubic-bezier(0.16, 1, 0.3, 1).", kind: "value" },
];

const at = (theme: Theme, path: readonly string[]) => path.reduce((value, key) => value?.[key], theme) as Record<string, string>;
const setAt = (theme: Theme, path: readonly string[], key: string, value: string): Theme => {
  const next = structuredClone(theme);
  at(next, path)[key] = value;
  return next;
};
const isHex6 = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

export function DesignPage({ onSignedOut, onChanged }: { onSignedOut: () => void; onChanged: () => void }) {
  const { data, error, reload } = useLoad(() => api<DocumentView>("GET", "/admin/documents/theme"), [], onSignedOut);
  const [theme, setTheme] = useState<Theme | null>(null);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  useEffect(() => { if (data) { setTheme(structuredClone(data.draft ?? data.published)); setDirty(false); } }, [data]);
  const errors = useMemo(() => {
    const result = theme ? ThemeSchema.safeParse(theme) : null;
    return new Map(result && !result.success ? result.error.issues.map((issue) => [issue.path.join("."), issue.message] as const) : []);
  }, [theme]);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || !theme) return <p className="muted">Loading…</p>;

  const warnings = contrastPairs.flatMap((pair) => {
    const ratio = contrastRatio(theme.color?.[pair.text] ?? "", theme.color?.[pair.background] ?? "");
    return ratio !== null && ratio < 4.5 ? [`${pair.where} (${pair.text} on ${pair.background}) has a contrast of ${ratio.toFixed(2)} : 1; text needs at least 4.5 : 1.`] : [];
  });
  const edit = (path: readonly string[], key: string, value: string) => { setTheme(setAt(theme, path, key, value)); setDirty(true); setNotice(null); };

  async function save() {
    setNotice(null);
    try {
      await api("PUT", "/admin/documents/theme", { content: theme }, { "if-match": String(data!.version) });
      setDirty(false);
      setNotice({ tone: "ok", text: "Draft saved. Preview shows it; Publish puts it on the site." });
      reload(); onChanged();
    } catch (failure) {
      setNotice({ tone: "error", text: failure instanceof ApiError && failure.status === 409 && /changed since/.test(failure.message) ? "This changed in another tab. Reload to see the latest version." : message(failure) });
    }
  }
  async function reset() {
    if (!confirm("Reset the design to what is published? Your unpublished design changes are discarded.")) return;
    try { await api("DELETE", "/admin/documents/theme/draft"); reload(); onChanged(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }

  return (
    <section>
      <PageHeader eyebrow={data.draft ? "Design · Unpublished changes" : data.customized ? "Design · Published" : "Design · Repository default"} title="Design" actions={<>
        {data.draft && <button className="button" onClick={reset}>Reset to published</button>}
        <button className="button button--primary" onClick={save} disabled={errors.size > 0 || !dirty}>Save draft</button>
      </>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {errors.size > 0 && <Notice tone="error">{`${errors.size === 1 ? "One value needs" : `${errors.size} values need`} attention before saving.`}</Notice>}
      {warnings.map((warning) => <Notice key={warning} tone="info">{warning}</Notice>)}
      {dirty && <p className="muted" role="status">Unsaved changes</p>}
      {GROUPS.map((group) => (
        <details key={group.title} className="list-item" open={group.kind === "color"}>
          <summary>{group.title}</summary>
          <p className="field-hint">{group.hint}</p>
          <div className="token-grid">
            {Object.entries(at(theme, group.path) ?? {}).map(([key, value]) => {
              const id = `token-${group.path.join("-")}-${key}`;
              const problem = errors.get([...group.path, key].join("."));
              return (
                <div key={key} className="field token">
                  <label className="field-label" htmlFor={id}>{key}</label>
                  <span className="field-row">
                    {group.kind === "color" && <input type="color" className="swatch" aria-label={`${key} colour picker`} value={isHex6(value) ? value : "#000000"} disabled={!isHex6(value)} onChange={(event) => edit(group.path, key, event.target.value)} />}
                    <input id={id} className="input" value={value} aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-error` : undefined} onChange={(event) => edit(group.path, key, event.target.value)} />
                  </span>
                  {problem && <span className="field-error" id={`${id}-error`}>{problem}</span>}
                </div>
              );
            })}
          </div>
        </details>
      ))}
      <p><a className="button" href="/admin/preview.html" target="_blank" rel="noopener">Preview the site with saved drafts ↗</a></p>
    </section>
  );
}
