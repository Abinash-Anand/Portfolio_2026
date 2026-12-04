import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { applyTheme } from "../src/engine/theme.ts";
import { ThemeSchema, type Theme } from "../src/schema/theme.ts";
import { api, type SiteDocument } from "./api";
import { Field, Notice, PageHeader, message, useLoad, useUnsavedGuard } from "./ui";

type TokenField = { key: string; path: string[]; value: string | number; kind: "color" | "text" | "number" };
type TokenGroup = { title: string; fields: TokenField[] };

function fields(path: string[], record: Record<string, string | number>, kind?: TokenField["kind"]): TokenField[] {
  return Object.entries(record).map(([key, value]) => ({ key, path: [...path, key], value, kind: kind ?? (typeof value === "number" ? "number" : "text") }));
}

function groups(theme: Theme): TokenGroup[] {
  return [
    { title: "Colours", fields: fields(["color"], theme.color, "color") },
    { title: "Type sizes", fields: [
      ...fields(["font", "family"], theme.font.family),
      ...fields(["font", "weight"], theme.font.weight),
      ...fields(["text"], theme.text),
      ...fields(["tracking"], theme.tracking),
      ...fields(["leading"], theme.leading),
    ] },
    { title: "Spacing and surfaces", fields: [
      ...fields(["space"], theme.space),
      ...fields(["radius"], theme.radius),
      ...fields(["line"], theme.line),
      ...fields(["z"], theme.z),
    ] },
    { title: "Motion", fields: [...fields(["motion", "ease"], theme.motion.ease), ...fields(["motion", "duration"], theme.motion.duration)] },
  ];
}

function colorValue(value: string): { channels: [number, number, number]; alpha: number } | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(value.trim());
  if (hex) {
    const digits = hex[1]!.length === 3 ? [...hex[1]!].map((digit) => `${digit}${digit}`).join("") : hex[1]!;
    const channels = [0, 2, 4].map((offset) => Number.parseInt(digits.slice(offset, offset + 2), 16)) as [number, number, number];
    return { channels, alpha: digits.length === 8 ? Number.parseInt(digits.slice(6, 8), 16) / 255 : 1 };
  }
  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(1(?:\.0+)?|0|0?\.\d+))?\s*\)$/i.exec(value.trim());
  if (!rgb) return null;
  return { channels: [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])].map((channel) => Math.min(255, channel)) as [number, number, number], alpha: rgb[4] === undefined ? 1 : Number(rgb[4]) };
}

function contrastRatio(foreground: string, background: string): number | null {
  const linear = (value: number) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const foregroundColor = colorValue(foreground);
  const backgroundColor = colorValue(background);
  if (!foregroundColor || !backgroundColor || backgroundColor.alpha < 1) return null;
  const compositedForeground = foregroundColor.channels.map((channel, index) => channel * foregroundColor.alpha + backgroundColor.channels[index]! * (1 - foregroundColor.alpha));
  const luminance = (channels: number[]) => 0.2126 * linear(channels[0]!) + 0.7152 * linear(channels[1]!) + 0.0722 * linear(channels[2]!);
  const first = luminance(compositedForeground);
  const second = luminance(backgroundColor.channels);
  const [lighter, darker] = first >= second ? [first, second] : [second, first];
  return (lighter + 0.05) / (darker + 0.05);
}

function replaceToken(theme: Theme, path: string[], nextValue: string | number): Theme {
  const next = structuredClone(theme) as unknown as Record<string, unknown>;
  let target = next;
  for (const key of path.slice(0, -1)) target = target[key] as Record<string, unknown>;
  target[path.at(-1)!] = nextValue;
  return next as unknown as Theme;
}

export function DesignPage({ onSignedOut, onChanged }: { onSignedOut: () => void; onChanged: () => void }) {
  const { data, error, reload } = useLoad(() => api<SiteDocument>("GET", "/admin/documents/theme"), [], onSignedOut);
  const [value, setValue] = useState<Theme | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [previewReady, setPreviewReady] = useState(false);
  const previewRef = useRef<HTMLIFrameElement>(null);
  useUnsavedGuard(dirty);

  useEffect(() => {
    if (!data) return;
    const parsed = ThemeSchema.safeParse(data.draft ?? data.published);
    if (!parsed.success) { setLoadError(`The saved theme is invalid: ${parsed.error.issues[0]?.message ?? "check its values"}`); return; }
    setLoadError(null); setValue(parsed.data); setDirty(false);
  }, [data]);

  const validation = useMemo(() => value ? ThemeSchema.safeParse(value) : null, [value]);
  useEffect(() => {
    const doc = previewRef.current?.contentDocument;
    if (previewReady && doc && validation?.success) applyTheme(validation.data, doc);
  }, [previewReady, validation]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (loadError) return <Notice tone="error">{loadError}</Notice>;
  if (!data || !value || !validation) return <p className="muted">Loading design tokens…</p>;

  const documentData = data;
  const themeValue = value;
  const themeValidation = validation;
  const pairs: [string, number | null][] = [
    ["Ink on paper", contrastRatio(value.color.ink ?? "", value.color.paper ?? "")],
    ["Muted text on paper", contrastRatio(value.color.muted ?? "", value.color.paper ?? "")],
  ];
  const groupsToRender = groups(themeValue);
  const contrastWarnings = pairs.filter((entry): entry is [string, number] => entry[1] !== null && entry[1] < 4.5);
  const validationMessage = themeValidation.success ? null : `Theme needs attention: ${themeValidation.error.issues[0]?.path.join(".") || "theme"} — ${themeValidation.error.issues[0]?.message ?? "check the value"}`;

  async function save() {
    if (!themeValidation.success) return;
    setNotice(null);
    try {
      await api("PUT", "/admin/documents/theme", { content: themeValidation.data }, { "if-match": String(documentData.version) });
      setNotice({ tone: "ok", text: "Theme draft saved. Preview it, then publish to put it on the site." });
      reload(); onChanged();
    } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }

  async function reset() {
    const hasDraft = documentData.draft !== null;
    if (hasDraft && !confirm("Discard the unpublished theme changes and reset to the published version?")) return;
    if (hasDraft) {
      try { await api("DELETE", "/admin/documents/theme/draft"); reload(); onChanged(); setNotice({ tone: "ok", text: "Theme reset to the published version." }); }
      catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
      return;
    }
    const published = ThemeSchema.safeParse(documentData.published);
    if (published.success) { setValue(published.data); setDirty(false); setNotice({ tone: "ok", text: "Theme reset to the published version." }); }
  }

  return (
    <section>
      <PageHeader eyebrow="Site" title="Design" actions={<>
        <button className="button" onClick={reset}>Reset to published</button>
        <a className="button" href="/admin/preview.html" target="_blank" rel="noopener">Preview saved drafts ↗</a>
        <button className="button button--primary" onClick={save} disabled={!dirty || !validation.success}>Save draft</button>
      </>} />
      <p className="muted">Edit semantic design tokens. Values are checked against the shared theme schema before saving and before they reach the live sample.</p>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {validationMessage && <Notice tone="error">{validationMessage}</Notice>}
      {contrastWarnings.length > 0 && <Notice>Contrast warning: {contrastWarnings.map(([label, ratio]) => `${label} is ${ratio.toFixed(1)}:1`).join("; ")}. Keep text/background pairs at or above 4.5:1.</Notice>}
      {groupsToRender.map((group, groupIndex) => (
        <details className="token-group" key={group.title} open={groupIndex === 0}>
          <summary>{group.title}</summary>
          <div className="token-grid">
            {group.fields.map((field) => {
              const label = `${field.path[0] === "color" ? "Color" : group.title === "Motion" ? "Motion" : "Token"} ${field.key}`;
              const swatchStyle = field.kind === "color" && themeValidation.success ? { "--token-color": themeValidation.data.color[field.key] } as CSSProperties : undefined;
              return (
                <div className="token-field" key={field.path.join(".")}>
                  <Field label={label}>
                    <span className="token-value">
                      {field.kind === "color" && <span className="token-swatch" aria-hidden="true" style={swatchStyle} />}
                      <input
                        aria-label={label}
                        type={field.kind === "number" ? "number" : "text"}
                        step={field.path[0] === "font" && field.path[1] === "weight" ? 100 : "any"}
                        min={field.path[0] === "font" && field.path[1] === "weight" ? 100 : undefined}
                        max={field.path[0] === "font" && field.path[1] === "weight" ? 900 : undefined}
                        value={String(field.value)}
                        onChange={(event) => {
                          const raw = event.currentTarget.value;
                          setValue(replaceToken(themeValue, field.path, field.kind === "number" ? raw === "" ? Number.NaN : Number(raw) : raw));
                          setDirty(true); setNotice(null);
                        }}
                      />
                    </span>
                  </Field>
                </div>
              );
            })}
          </div>
        </details>
      ))}
      <section className="theme-preview" aria-labelledby="theme-preview-heading">
        <h2 id="theme-preview-heading">Live site preview</h2>
        <p className="muted">The sample updates as valid tokens change. Saved drafts also appear in the full preview.</p>
        <iframe ref={previewRef} title="Live theme preview" src="/" onLoad={() => setPreviewReady(true)} />
      </section>
    </section>
  );
}
