import { useEffect, useState, type ReactNode } from "react";
import { api, uploadAsset, uploadPdf } from "../api";
import { message } from "../ui";
import { humanize, type Spec } from "./spec";
import { loadModule, StaleDashboard } from "../staleBuild";

// The form engine: renders a spec over a JSON value and returns a new value on every edit. Errors come from the
// shared Zod schema, keyed by path ("2.end"), and are shown next to the field they belong to.

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export type FormContext = {
  readonly errors: ReadonlyMap<string, string>;
  readonly projects: readonly { slug: string; title: string }[];
  readonly experiences: readonly { id: string; label: string }[];
  readonly disciplines: readonly { id: string; label: string }[];
};

const idFor = (path: readonly (string | number)[]) => `f-${path.join("-") || "root"}`;
const pathKey = (path: readonly (string | number)[]) => path.join(".");

/** Sets `key` on a copy of `object`; `undefined` removes it. */
function set(object: Json, key: string, value: unknown): Json {
  const next = { ...(object ?? {}) };
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next;
}

function ErrorText({ path, ctx }: { path: readonly (string | number)[]; ctx: FormContext }) {
  const error = ctx.errors.get(pathKey(path));
  return error ? <span className="field-error" id={`${idFor(path)}-error`}>{error}</span> : null;
}

function Labelled({ spec, path, ctx, children }: { spec: Spec; path: readonly (string | number)[]; ctx: FormContext; children: ReactNode }) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={idFor(path)}>{spec.label}</label>
      {children}
      {spec.hint && <span className="field-hint" id={`${idFor(path)}-hint`}>{spec.hint}</span>}
      <ErrorText path={path} ctx={ctx} />
    </div>
  );
}

const describedBy = (spec: Spec, path: readonly (string | number)[], ctx: FormContext) =>
  [spec.hint && `${idFor(path)}-hint`, ctx.errors.has(pathKey(path)) && `${idFor(path)}-error`].filter(Boolean).join(" ") || undefined;

/** Text-like inputs that keep their own draft text, so typing commas or blank lines is not fought by parsing. */
function DraftInput({ value, parse, format, multiline, ...props }: { value: unknown; parse: (text: string) => unknown; format: (value: unknown) => string; multiline?: boolean; onValue: (value: unknown) => void } & Record<string, unknown>) {
  const [text, setText] = useState(() => format(value));
  useEffect(() => { if (JSON.stringify(parse(text)) !== JSON.stringify(value)) setText(format(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const { onValue, ...rest } = props as { onValue: (value: unknown) => void };
  const change = (next: string) => { setText(next); onValue(parse(next)); };
  return multiline
    ? <textarea {...rest} value={text} onChange={(event) => change(event.target.value)} />
    : <input {...rest} value={text} onChange={(event) => change(event.target.value)} />;
}

export function FormFields({ specs, value, path, ctx, onChange }: { specs: readonly Spec[]; value: Json; path: readonly (string | number)[]; ctx: FormContext; onChange: (value: Json) => void }) {
  // A spec with key "" edits the value itself (e.g. the shape of a list item), at the same path.
  return <>{specs.map((spec) => spec.key === ""
    ? <FormField key="__self" spec={spec} value={value} path={path} ctx={ctx} onChange={onChange} />
    : <FormField key={spec.key} spec={spec} value={value?.[spec.key]} path={[...path, spec.key]} ctx={ctx} onChange={(next) => onChange(set(value, spec.key, next))} />)}</>;
}

/** One field. `onChange(undefined)` removes an optional key. */
export function FormField({ spec, value, path, ctx, onChange }: { spec: Spec; value: Json; path: readonly (string | number)[]; ctx: FormContext; onChange: (value: Json) => void }) {
  const common = { id: idFor(path), "aria-invalid": ctx.errors.has(pathKey(path)) || undefined, "aria-describedby": describedBy(spec, path, ctx) };
  switch (spec.kind) {
    case "text": case "url": case "email": case "date": case "textarea": {
      const type = spec.kind === "textarea" || spec.kind === "text" ? "text" : spec.kind;
      const input = spec.kind === "textarea"
        ? <textarea {...common} className="input" rows={3} value={value ?? ""} onChange={(event) => onChange(spec.optional && !event.target.value ? undefined : event.target.value)} />
        : <input {...common} className="input" type={type} value={value ?? ""} onChange={(event) => onChange(spec.optional && !event.target.value ? undefined : event.target.value)} />;
      return <Labelled spec={spec} path={path} ctx={ctx}>{input}</Labelled>;
    }
    case "number":
      return (
        <Labelled spec={spec} path={path} ctx={ctx}>
          <input {...common} className="input input--short" type="number" step="any" value={value ?? ""} onChange={(event) => onChange(event.target.value === "" ? (spec.optional ? undefined : 0) : Number(event.target.value))} />
        </Labelled>
      );
    case "variant": {
      const current = spec.variants.find((variant) => variant.value === value?.[spec.discriminant]);
      return (
        <fieldset className="group">
          {spec.label && <legend>{spec.label}</legend>}
          {spec.hint && <p className="field-hint">{spec.hint}</p>}
          <label className="field-label" htmlFor={idFor(path)}>Type</label>
          <select id={idFor(path)} className="input" value={current?.value ?? ""} onChange={(event) => {
            const chosen = spec.variants.find((variant) => variant.value === event.target.value);
            onChange(chosen ? { ...chosen.empty(), [spec.discriminant]: chosen.value } : undefined);
          }}>
            {(spec.optional || !current) && <option value="">{spec.optional ? "None" : "—"}</option>}
            {spec.variants.map((variant) => <option key={variant.value} value={variant.value}>{variant.label}</option>)}
          </select>
          {current && <FormFields specs={current.fields} value={value} path={path} ctx={ctx} onChange={onChange} />}
          <ErrorText path={path} ctx={ctx} />
        </fieldset>
      );
    }
    case "month": {
      const now = spec.now !== undefined && value === null;
      return (
        <Labelled spec={spec} path={path} ctx={ctx}>
          <span className="field-row">
            <input {...common} className="input input--short" placeholder="YYYY-MM" value={value ?? ""} disabled={now} onChange={(event) => onChange(event.target.value)} />
            {spec.now && <label className="check"><input type="checkbox" checked={now} onChange={(event) => onChange(event.target.checked ? null : "")} />{spec.now}</label>}
          </span>
        </Labelled>
      );
    }
    case "toggle":
      return <div className="field"><label className="check"><input type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} />{spec.label}</label><ErrorText path={path} ctx={ctx} /></div>;
    case "select": {
      // A select with no options of its own picks one of the site's projects (e.g. an event's related project).
      const options = spec.options.length ? spec.options : ctx.projects.map((project) => [project.slug, project.title] as const);
      return (
        <Labelled spec={spec} path={path} ctx={ctx}>
          <select {...common} className="input" value={value ?? ""} onChange={(event) => onChange(spec.optional && !event.target.value ? undefined : event.target.value)}>
            {(spec.optional || !options.some(([option]) => option === value)) && <option value="">—</option>}
            {options.map(([option, label]) => <option key={option} value={option}>{label}</option>)}
          </select>
        </Labelled>
      );
    }
    case "lines":
      return (
        <Labelled spec={spec} path={path} ctx={ctx}>
          <DraftInput {...common} className="input" multiline rows={Math.max(3, spec.count ?? (value?.length ?? 0) + 1)} value={value}
            format={(current) => ((current as string[] | undefined) ?? []).join("\n")}
            parse={(text) => { const lines = text.split("\n").map((line) => line.trim()).filter(Boolean); return spec.optional && lines.length === 0 ? undefined : lines; }}
            onValue={onChange} />
        </Labelled>
      );
    case "chips":
      return (
        <Labelled spec={spec} path={path} ctx={ctx}>
          <DraftInput {...common} className="input" value={value}
            format={(current) => ((current as string[] | undefined) ?? []).join(", ")}
            parse={(text) => { const items = text.split(",").map((item) => item.trim()).filter(Boolean); return spec.optional && items.length === 0 ? undefined : items; }}
            onValue={onChange} />
        </Labelled>
      );
    case "refs": {
      const options = spec.source === "projects" ? ctx.projects.map((project) => [project.slug, project.title] as const) : ctx.disciplines.map((discipline) => [discipline.id, discipline.label] as const);
      const chosen: string[] = value ?? [];
      const toggle = (id: string, on: boolean) => {
        const next = on ? [...chosen, id] : chosen.filter((entry) => entry !== id);
        onChange(spec.optional && next.length === 0 ? undefined : next);
      };
      return (
        <fieldset className="field fieldset--inline" aria-describedby={describedBy(spec, path, ctx)}>
          <legend className="field-label">{spec.label}</legend>
          {options.map(([id, label]) => <label key={id} className="check"><input type="checkbox" checked={chosen.includes(id)} onChange={(event) => toggle(id, event.target.checked)} />{label}</label>)}
          <ErrorText path={path} ctx={ctx} />
        </fieldset>
      );
    }
    case "usedIn": {
      const uses: Json[] = value ?? [];
      const projects = uses.filter((use) => "project" in use).map((use) => use.project as string);
      const places = uses.filter((use) => "label" in use).map((use) => use.label as string);
      // Notes (how the tool was used there) survive changes to the selection.
      const noteOf = (key: string) => (uses.find((use) => use.project === key || use.label === key)?.note as string | undefined);
      const withNote = (entry: Record<string, string>, key: string) => { const note = noteOf(key); return note ? { ...entry, note } : entry; };
      const update = (nextProjects: string[], nextPlaces: string[]) => onChange([...nextProjects.map((project) => withNote({ project }, project)), ...nextPlaces.map((label) => withNote({ label }, label))]);
      const setNote = (key: string, note: string) => onChange(uses.map((use) => (use.project === key || use.label === key ? (note.trim() ? { ...use, note } : Object.fromEntries(Object.entries(use).filter(([field]) => field !== "note"))) : use)));
      return (
        <fieldset className="field" aria-describedby={describedBy(spec, path, ctx)}>
          <legend className="field-label">{spec.label}</legend>
          <span className="fieldset--inline">
            {ctx.projects.map((project) => <label key={project.slug} className="check"><input type="checkbox" checked={projects.includes(project.slug)} onChange={(event) => update(event.target.checked ? [...projects, project.slug] : projects.filter((slug) => slug !== project.slug), places)} />{project.title}</label>)}
          </span>
          <label className="field-label" htmlFor={`${idFor(path)}-places`}>Other places (comma-separated)</label>
          <DraftInput id={`${idFor(path)}-places`} className="input" value={places}
            format={(current) => (current as string[]).join(", ")}
            parse={(text) => text.split(",").map((item) => item.trim()).filter(Boolean)}
            onValue={(next) => update(projects, next as string[])} />
          {uses.length > 0 && <span className="field-label">How it was used there (optional; shown in the stack inspector)</span>}
          {uses.map((use) => {
            const key = (use.project ?? use.label) as string, name = use.project ? ctx.projects.find((project) => project.slug === use.project)?.title ?? key : key;
            return <label key={key} className="field-label" htmlFor={`${idFor(path)}-note-${key}`}>{name}<input id={`${idFor(path)}-note-${key}`} className="input" value={(use.note as string | undefined) ?? ""} placeholder="e.g. Typed API contracts shared by the UI and the server" onChange={(event) => setNote(key, event.target.value)} /></label>;
          })}
          <ErrorText path={path} ctx={ctx} />
        </fieldset>
      );
    }
    case "resultSource": {
      const kind = value?.kind === "experience" ? "experience" : "project";
      const options = kind === "project" ? ctx.projects.map(({ slug, title }) => [slug, title] as const) : ctx.experiences.map(({ id, label }) => [id, label] as const);
      const id = idFor(path);
      return (
        <fieldset className="field" aria-describedby={describedBy(spec, path, ctx)}>
          <legend className="field-label">{spec.label}</legend>
          <label className="field-label" htmlFor={`${id}-kind`}>Source type</label>
          <select id={`${id}-kind`} className="input" value={kind} onChange={(event) => {
            const nextKind = event.target.value as "project" | "experience";
            const firstId = nextKind === "project" ? ctx.projects[0]?.slug : ctx.experiences[0]?.id;
            onChange({ kind: nextKind, id: firstId ?? "" });
          }}>
            <option value="project">Project</option>
            <option value="experience">Role</option>
          </select>
          <label className="field-label" htmlFor={`${id}-id`}>{kind === "project" ? "Project" : "Role"}</label>
          <select id={`${id}-id`} className="input" value={value?.id ?? ""} onChange={(event) => onChange({ kind, id: event.target.value })}>
            <option value="">—</option>
            {options.map(([option, label]) => <option key={option} value={option}>{label}</option>)}
          </select>
          <ErrorText path={[...path, "id"]} ctx={ctx} />
        </fieldset>
      );
    }
    case "group": {
      const included = value !== undefined && value !== null;
      if (spec.collapsed) return (
        <details className="group group--collapsed">
          <summary>{spec.label}</summary>
          {spec.hint && <p className="field-hint">{spec.hint}</p>}
          <FormFields specs={spec.fields} value={value ?? {}} path={path} ctx={ctx} onChange={onChange} />
        </details>
      );
      return (
        <fieldset className="group">
          {spec.label && <legend>{spec.label}</legend>}
          {spec.hint && <p className="field-hint">{spec.hint}</p>}
          {spec.optional && <label className="check"><input type="checkbox" checked={included} onChange={(event) => onChange(event.target.checked ? spec.optional!() : undefined)} />Include</label>}
          {(included || !spec.optional) && <FormFields specs={spec.fields} value={value ?? {}} path={path} ctx={ctx} onChange={onChange} />}
          <ErrorText path={path} ctx={ctx} />
        </fieldset>
      );
    }
    case "list":
      return <ListField spec={spec} value={value ?? []} path={path} ctx={ctx} onChange={onChange} />;
    case "highlights":
      return <HighlightsField spec={spec} value={value ?? []} path={path} ctx={ctx} onChange={onChange} />;
    case "resume":
      return <ResumeField value={value} path={path} ctx={ctx} onChange={onChange} />;
    case "media":
      return <MediaField spec={spec} value={value} path={path} ctx={ctx} onChange={onChange} />;
    case "auto":
      return <AutoField label={spec.label} value={value ?? {}} path={path} ctx={ctx} onChange={onChange} />;
    case "json":
      return <JsonField spec={spec} value={value} path={path} ctx={ctx} onChange={onChange} />;
  }
}

function ListField({ spec, value, path, ctx, onChange }: { spec: Extract<Spec, { kind: "list" }>; value: Json[]; path: readonly (string | number)[]; ctx: FormContext; onChange: (value: Json) => void }) {
  const move = (from: number, to: number) => { const next = [...value]; const [item] = next.splice(from, 1); next.splice(to, 0, item); onChange(next); };
  const name = (item: Json, index: number) => (spec.title && typeof item?.[spec.title] === "string" && item[spec.title]) || `Item ${index + 1}`;
  return (
    <fieldset className="group list">
      {spec.label && <legend>{spec.label}</legend>}
      {spec.hint && <p className="field-hint">{spec.hint}</p>}
      <ErrorText path={path} ctx={ctx} />
      {value.map((item, index) => (
        <details key={index} className="list-item" open={value.length <= 3 || index === 0 || index === value.length - 1}>
          <summary>{name(item, index)}</summary>
          {!spec.fixed && (
            <div className="list-actions">
              <button type="button" className="button button--small" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label={`Move up: ${name(item, index)}`}>Move up</button>
              <button type="button" className="button button--small" onClick={() => move(index, index + 1)} disabled={index === value.length - 1} aria-label={`Move down: ${name(item, index)}`}>Move down</button>
              <button type="button" className="button button--small" onClick={() => confirm(`Remove “${name(item, index)}”?`) && onChange(value.filter((_, position) => position !== index))} aria-label={`Remove: ${name(item, index)}`}>Remove</button>
            </div>
          )}
          <FormFields specs={spec.fields} value={item} path={[...path, index]} ctx={ctx} onChange={(next) => onChange(value.map((entry, position) => (position === index ? next : entry)))} />
        </details>
      ))}
      {!spec.fixed && <button type="button" className="button" onClick={() => onChange([...value, spec.empty()])}>Add {spec.label ? spec.label.toLowerCase().replace(/s$/, "") : "item"}</button>}
    </fieldset>
  );
}

/** Objects of strings, labelled from their keys (interface labels). Lists of strings are one per line. */
function AutoField({ label, value, path, ctx, onChange }: { label: string; value: Json; path: readonly (string | number)[]; ctx: FormContext; onChange: (value: Json) => void }) {
  const fields: Spec[] = Object.entries(value).map(([key, entry]) =>
    typeof entry === "string" ? { kind: "text", key, label: humanize(key) }
      : Array.isArray(entry) && entry.every((item) => typeof item === "string") ? { kind: "lines", key, label: humanize(key), count: entry.length }
        : entry && typeof entry === "object" && !Array.isArray(entry) ? { kind: "auto", key, label: humanize(key) }
          : typeof entry === "boolean" ? { kind: "toggle", key, label: humanize(key) }
            : { kind: "json", key, label: humanize(key) });
  const body = <FormFields specs={fields} value={value} path={path} ctx={ctx} onChange={onChange} />;
  return label ? <fieldset className="group"><legend>{label}</legend>{body}</fieldset> : body;
}

function JsonField({ spec, value, path, ctx, onChange }: { spec: Extract<Spec, { kind: "json" }>; value: Json; path: readonly (string | number)[]; ctx: FormContext; onChange: (value: Json) => void }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <Labelled spec={{ ...spec, hint: spec.hint ?? "Structured value, edited as JSON." }} path={path} ctx={ctx}>
      <DraftInput id={idFor(path)} className="input json-field" multiline rows={6} spellCheck={false} value={value}
        format={(current) => (current === undefined ? "" : JSON.stringify(current, null, 2))}
        parse={(text) => { try { const parsed = text.trim() ? JSON.parse(text) : undefined; setError(null); return parsed; } catch (failure) { setError(`Not valid JSON: ${message(failure)}`); return value; } }}
        onValue={(next) => onChange(next === undefined && !spec.optional ? value : next)} />
      {error && <span className="field-error">{error}</span>}
    </Labelled>
  );
}

type Highlight = string | { text: string; evidence: string; discipline?: string };

/** Highlights: each a line of text; choosing an evidence level (and optionally a discipline) makes it count as proof. */
function HighlightsField({ spec, value, path, ctx, onChange }: { spec: Spec; value: Highlight[]; path: readonly (string | number)[]; ctx: FormContext; onChange: (value: Json) => void }) {
  const parts = (item: Highlight) => (typeof item === "string" ? { text: item, evidence: "", discipline: "" } : { text: item.text, evidence: item.evidence, discipline: item.discipline ?? "" });
  const build = (text: string, evidence: string, discipline: string): Highlight => (evidence ? { text, evidence, ...(discipline ? { discipline } : {}) } : text);
  const update = (index: number, patch: Partial<ReturnType<typeof parts>>) => {
    const next = { ...parts(value[index]!), ...patch };
    onChange(value.map((item, position) => (position === index ? build(next.text, next.evidence, next.evidence ? next.discipline : "") : item)));
  };
  return (
    <fieldset className="group list">
      <legend>{spec.label}</legend>
      {spec.hint && <p className="field-hint">{spec.hint}</p>}
      {value.map((item, index) => {
        const { text, evidence, discipline } = parts(item);
        const id = `${idFor(path)}-${index}`;
        return (
          <div key={index} className="highlight-row">
            <label className="field-label" htmlFor={id}>{`Highlight ${index + 1}`}</label>
            <input id={id} className="input" value={text} onChange={(event) => update(index, { text: event.target.value })} />
            <span className="field-row">
              <select className="input" aria-label={`Evidence for highlight ${index + 1}`} value={evidence} onChange={(event) => update(index, { evidence: event.target.value })}>
                <option value="">No evidence level</option>
                {[["verified", "Verified"], ["author_reported", "Self-reported"], ["prototype", "Prototype"]].map(([option, label]) => <option key={option} value={option}>{label}</option>)}
              </select>
              <select className="input" aria-label={`Discipline for highlight ${index + 1}`} value={discipline} disabled={!evidence} onChange={(event) => update(index, { discipline: event.target.value })}>
                <option value="">No discipline</option>
                {ctx.disciplines.map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
              </select>
              <button type="button" className="button button--small" onClick={() => onChange(value.filter((_, position) => position !== index))} aria-label={`Remove: highlight ${index + 1}`}>Remove</button>
            </span>
            <ErrorText path={[...path, index]} ctx={ctx} />
          </div>
        );
      })}
      <button type="button" className="button" onClick={() => onChange([...value, ""])}>Add highlight</button>
    </fieldset>
  );
}

type Asset = { id: string; filename: string; sha256: string; size: number; createdAt: string };

/** The CV link: none, a link (a path in public/ or an https URL), or an uploaded PDF. */
function ResumeField({ value, path, ctx, onChange }: { value: Json; path: readonly (string | number)[]; ctx: FormContext; onChange: (value: Json) => void }) {
  const mode = value === null || value === undefined ? "none" : "asset" in value ? "file" : "link";
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const load = () => api<Asset[]>("GET", "/admin/assets").then(setAssets, (failure) => setStatus(message(failure)));
  useEffect(() => { if (mode === "file") void load(); }, [mode]);
  const label = value?.label ?? "Download CV";
  const choose = (asset: Asset) => onChange({ label, asset: { id: asset.id, filename: asset.filename, sha256: asset.sha256, size: asset.size } });
  async function upload(file: File | undefined) {
    if (!file) return;
    setStatus("Uploading…");
    try { const asset = await uploadPdf(file); await load(); choose({ ...asset, createdAt: "" }); setStatus(`Uploaded ${asset.filename}.`); }
    catch (failure) { setStatus(message(failure)); }
  }
  return (
    <fieldset className="group">
      <legend>CV link in the footer</legend>
      <span className="fieldset--inline" role="radiogroup" aria-label="CV source">
        {([["none", "No CV link"], ["link", "A link"], ["file", "An uploaded PDF"]] as const).map(([option, text]) => (
          <label key={option} className="check"><input type="radio" name="resume-mode" checked={mode === option} onChange={() => onChange(option === "none" ? null : option === "link" ? { label, href: "" } : { label, asset: undefined })} />{text}</label>
        ))}
      </span>
      {mode !== "none" && <FormField spec={{ kind: "text", key: "label", label: "Link text" }} value={value.label} path={[...path, "label"]} ctx={ctx} onChange={(next) => onChange({ ...value, label: next })} />}
      {mode === "link" && <FormField spec={{ kind: "text", key: "href", label: "Link", hint: "A PDF path in public/ (e.g. /cv.pdf) or an https URL." }} value={value.href} path={[...path, "href"]} ctx={ctx} onChange={(next) => onChange({ ...value, href: next })} />}
      {mode === "file" && (
        <div className="field">
          <label className="field-label" htmlFor="resume-file">Uploaded file</label>
          <select id="resume-file" className="input" value={value.asset?.id ?? ""} onChange={(event) => { const asset = assets?.find((entry) => entry.id === event.target.value); if (asset) choose(asset); }}>
            <option value="">{assets === null ? "Loading…" : assets.length ? "Choose a file" : "No files uploaded yet"}</option>
            {assets?.map((asset) => <option key={asset.id} value={asset.id}>{`${asset.filename} (${Math.round(asset.size / 1024)} KB)`}</option>)}
          </select>
          <label className="button file-button">Upload PDF (up to 5 MB)<input type="file" accept="application/pdf,.pdf" onChange={(event) => void upload(event.target.files?.[0])} /></label>
          {status && <span className="field-hint" role="status">{status}</span>}
          <ErrorText path={[...path, "asset"]} ctx={ctx} />
        </div>
      )}
      <ErrorText path={path} ctx={ctx} />
    </fieldset>
  );
}

/** Decodes an image in the browser and re-encodes it as WebP, at most 1600 px wide (docs/redesign/MEDIA.md §2). */
export async function toWebp(file: Blob, maxWidth = 1600): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("This browser cannot read that image. Export it as JPEG or PNG and try again."); });
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.round(bitmap.width * scale), height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (!blob || blob.type !== "image/webp") throw new Error("This browser cannot save WebP images. Use Chrome, Edge or Firefox.");
  return { blob, width, height };
}

let videoStatus: Promise<{ video: boolean }> | null = null;

function MediaField({ spec, value, path, ctx, onChange }: { spec: Extract<Spec, { kind: "media" }>; value: Json; path: readonly (string | number)[]; ctx: FormContext; onChange: (value: Json) => void }) {
  const [status, setStatus] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [video, setVideo] = useState<boolean | null>(null);
  const [preset, setPreset] = useState<"preview" | "demo">(spec.walkthrough ? "demo" : "preview");
  const [start, setStart] = useState("0");
  const id = `media-${path.join("-")}`;
  useEffect(() => {
    videoStatus ??= api<{ video: boolean }>("GET", "/admin/media/status").catch(() => ({ video: false }));
    void videoStatus.then((answer) => setVideo(answer.video));
  }, []);
  async function upload(file: File | undefined) {
    if (!file) return;
    try {
      setStatus("Resizing…");
      const { blob, width, height } = await toWebp(file);
      setStatus(`Uploading ${Math.round(blob.size / 1024)} KB…`);
      const asset = await uploadAsset(blob, "image/webp", file.name);
      onChange({ kind: "image", asset, alt: value?.alt ?? "", width, height });
      setStatus(`Uploaded (${width} × ${height}, ${Math.round(blob.size / 1024)} KB). Add the alt text below.`);
    } catch (failure) { setStatus(message(failure)); }
  }
  async function uploadVideo(file: File | undefined) {
    if (!file) return;
    try {
      const { compressVideo, uploadToStorage } = await loadModule(() => import("./video"));
      setStatus("Compressing… 0% (keep this tab in front)");
      const result = await compressVideo(file, spec.walkthrough ? "demo" : preset, Number(start) || 0, (share) => setStatus(`Compressing… ${Math.round(share * 100)}% (keep this tab in front)`));
      setStatus(`Compressed ${Math.round(file.size / 1024 / 1024)} MB to ${(result.video.size / 1024 / 1024).toFixed(1)} MB (${result.width} × ${result.height}, ${result.seconds} s). Uploading…`);
      const [src, poster] = await Promise.all([uploadToStorage("video", result.video), uploadToStorage("poster", result.poster)]);
      onChange({ kind: "video", src, poster, alt: value?.alt ?? "", width: result.width, height: result.height, ...(spec.walkthrough ? { seconds: result.seconds } : {}) });
      setStatus(`Uploaded ${(result.video.size / 1024 / 1024).toFixed(1)} MB. Add the alt text below.`);
    } catch (failure) { setStale(failure instanceof StaleDashboard); setStatus(message(failure)); }
  }
  const preview = value?.kind === "video" ? value.poster : value?.asset ? `/api/admin/assets/${value.asset.id}/file` : value?.src;
  return (
    <fieldset className="group">
      <legend>{spec.label}</legend>
      {spec.hint && <p className="field-hint">{spec.hint}</p>}
      {value ? (
        <>
          {preview && <img className="media-thumb" src={preview} alt="" width={value.width} height={value.height} />}
          {value.kind === "video" && <p className="field-hint">{`Video, ${value.width} × ${value.height}; the poster is shown above.`}</p>}
          <FormField spec={{ kind: "text", key: "alt", label: "Alt text", hint: "What it shows, for people who cannot see it." }} value={value.alt} path={[...path, "alt"]} ctx={ctx} onChange={(next) => onChange({ ...value, alt: next ?? "" })} />
          {spec.walkthrough && value.kind === "video" && (
            <FormField spec={{ kind: "text", key: "captions", label: "Captions (optional)", hint: "An HTTPS link to a WebVTT (.vtt) file. Shown as subtitles the viewer can turn on.", optional: true }} value={value.captions} path={[...path, "captions"]} ctx={ctx}
              onChange={(next) => { const { captions: _drop, ...rest } = value; onChange(typeof next === "string" && next.trim() ? { ...rest, captions: next.trim() } : rest); }} />
          )}
          <button type="button" className="button button--small" onClick={() => { onChange(undefined); setStatus(null); }}>{value.kind === "video" ? "Remove video" : "Remove image"}</button>
        </>
      ) : (
        <>
          {!spec.walkthrough && <label className="button file-button" htmlFor={id}>Upload image<input id={id} type="file" accept="image/*" onChange={(event) => void upload(event.target.files?.[0])} /></label>}
          {!spec.walkthrough && <p className="field-hint">Resized to WebP (at most 1600 px wide) in this browser before upload; the original never leaves your computer.</p>}
          {video === true && spec.walkthrough && <p className="field-hint">Demo video: up to 2 min, 1080p, silent. Compression takes about as long as the video; keep this tab in front.</p>}
          {video === true && (
            <div className="field">
              {!spec.walkthrough && <label className="field-label" htmlFor={`${id}-preset`}>Or a video</label>}
              {!spec.walkthrough && <select id={`${id}-preset`} className="input" value={preset} onChange={(event) => setPreset(event.target.value as "preview" | "demo")}>
                <option value="preview">Preview clip (up to 6 s, 720p, silent)</option>
                <option value="demo">Demo video (up to 2 min, 1080p, silent)</option>
              </select>}
              <label className="field-label" htmlFor={`${id}-start`}>Start at (seconds)</label>
              <input id={`${id}-start`} className="input" type="number" min="0" step="0.5" value={start} onChange={(event) => setStart(event.target.value)} />
              <label className="button file-button" htmlFor={`${id}-video`}>Upload video<input id={`${id}-video`} type="file" accept="video/*" onChange={(event) => void uploadVideo(event.target.files?.[0])} /></label>
              <p className="field-hint">Compressed in this browser before upload (use Chrome or Edge on a laptop); the original never leaves your computer.</p>
            </div>
          )}
          {video === false && <p className="field-hint">Video needs the video storage set up first (owner task D.2, docs/redesign/MEDIA.md §5).</p>}
        </>
      )}
      {status && <span className="field-hint" role="status">{status}</span>}
      {stale && <button type="button" className="button button--small" onClick={() => location.reload()}>Reload dashboard</button>}
      <ErrorText path={path} ctx={ctx} />
    </fieldset>
  );
}
