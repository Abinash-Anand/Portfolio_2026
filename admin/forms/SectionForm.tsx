import type { ReactNode } from "react";
import { Field } from "../ui";
import type { FormField } from "./sectionSpecs";
import type { ProjectSummary } from "../api";

export function getAtPath(value: unknown, path: string): unknown {
  if (!path) return value;
  return path.split(".").reduce<unknown>((current, key) => {
    if (Array.isArray(current)) return current[Number(key)];
    if (current && typeof current === "object") return (current as Record<string, unknown>)[key];
    return undefined;
  }, value);
}

export function setAtPath(value: unknown, path: string, next: unknown): unknown {
  if (!path) return next;
  const [head, ...tail] = path.split(".");
  if (Array.isArray(value)) {
    const copy = [...value]; const index = Number(head);
    copy[index] = setAtPath(copy[index], tail.join("."), next);
    return copy;
  }
  const copy = value && typeof value === "object" ? { ...(value as Record<string, unknown>) } : {};
  copy[head!] = tail.length ? setAtPath(copy[head!], tail.join("."), next) : next;
  return copy;
}

export function parseChips(value: string): string[] {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
}

type Props = { fields: readonly FormField[]; value: unknown; onChange: (value: unknown) => void; errors: Record<string, string>; projects: ProjectSummary[] };

export function SectionForm(props: Props) {
  return <div className="section-form">{props.fields.map((field, index) => <RenderField key={`${field.path}-${index}`} {...props} field={field} parentPath="" />)}</div>;
}

function RenderField({ field, parentPath, value, onChange, errors, projects }: Omit<Props, "fields"> & { field: FormField; parentPath: string }) {
  const path = [parentPath, field.path].filter(Boolean).join(".");
  const current = getAtPath(value, path);
  const error = errors[path];
  const update = (next: unknown) => onChange(setAtPath(value, path, next));
  const control = (element: ReactNode) => <>{element}{error && <span className="error-text" role="alert">{error}</span>}</>;

  if (field.kind === "group") return <fieldset className="panel form-group"><legend>{field.label}</legend>{field.fields.map((child, index) => <RenderField key={`${child.path}-${index}`} field={child} parentPath={path} value={value} onChange={onChange} errors={errors} projects={projects} />)}</fieldset>;
  if (field.kind === "list") {
    const items = Array.isArray(current) ? current : [];
    const setItems = (next: unknown[]) => update(next);
    return <fieldset className="panel form-list"><legend>{field.label}</legend>{items.map((_, itemIndex) => {
      const itemPath = [path, String(itemIndex)].filter(Boolean).join(".");
      return <section className="form-list-item" key={`${itemPath}-${itemIndex}`} aria-label={`${field.itemLabel} ${itemIndex + 1}`}>
        <h3>{field.itemLabel} {itemIndex + 1}</h3>
        <div className="form-list-actions">
          <button type="button" className="icon" aria-label={`Move ${field.itemLabel.toLowerCase()} ${itemIndex + 1} up`} disabled={itemIndex === 0} onClick={() => { const copy = [...items]; [copy[itemIndex - 1], copy[itemIndex]] = [copy[itemIndex]!, copy[itemIndex - 1]!]; setItems(copy); }}>↑</button>
          <button type="button" className="icon" aria-label={`Move ${field.itemLabel.toLowerCase()} ${itemIndex + 1} down`} disabled={itemIndex === items.length - 1} onClick={() => { const copy = [...items]; [copy[itemIndex], copy[itemIndex + 1]] = [copy[itemIndex + 1]!, copy[itemIndex]!]; setItems(copy); }}>↓</button>
          <button type="button" className="link" disabled={items.length <= (field.min ?? 0)} onClick={() => { if (confirm(`Remove ${field.itemLabel.toLowerCase()} ${itemIndex + 1}?`)) setItems(items.filter((__, i) => i !== itemIndex)); }}>Remove</button>
        </div>
        {field.fields.map((child, index) => <RenderField key={`${child.path}-${index}`} field={child} parentPath={itemPath} value={value} onChange={onChange} errors={errors} projects={projects} />)}
      </section>;
    })}
      {items.length < (field.max ?? Infinity) && <button type="button" className="button" onClick={() => setItems([...items, structuredClone(field.defaultItem)])}>Add {field.itemLabel.toLowerCase()}</button>}
    </fieldset>;
  }
  if (field.kind === "toggle") return <div className="form-control"><label className="toggle"><input type="checkbox" checked={current === true} onChange={(event) => update(event.target.checked)} />{field.label}</label>{error && <span className="error-text" role="alert">{error}</span>}</div>;
  if (field.kind === "nullableMonth") return <div className="form-control"><Field label={field.label} hint={field.hint}><input type="text" inputMode="numeric" placeholder="YYYY or YYYY-MM" value={typeof current === "string" ? current : ""} disabled={current === null} onChange={(event) => update(event.target.value)} /></Field><label className="toggle"><input type="checkbox" checked={current === null} onChange={(event) => update(event.target.checked ? null : "")} />{field.nowLabel}</label>{error && <span className="error-text" role="alert">{error}</span>}</div>;
  if (field.kind === "chips") return <Field label={field.label} hint={field.hint}>{control(<textarea rows={Math.min(8, Math.max(3, Array.isArray(current) ? current.length : 3))} value={Array.isArray(current) ? current.join("\n") : ""} onChange={(event) => update(parseChips(event.target.value))} />)}</Field>;
  if (field.kind === "uses") {
    const entries = Array.isArray(current) ? current : [];
    const change = (index: number, entry: unknown) => update(entries.map((item, i) => i === index ? entry : item));
    return <div className="form-control"><span className="field-label">{field.label}</span>{entries.map((entry, index) => {
      const project = entry && typeof entry === "object" && "project" in entry;
      return <div className="form-inline-item" key={index}><select aria-label={`${field.label} type ${index + 1}`} value={project ? "project" : "label"} onChange={(event) => change(index, event.target.value === "project" ? { project: "" } : { label: "" })}><option value="project">Project</option><option value="label">Place</option></select>{project ? <select aria-label={`${field.label} project ${index + 1}`} value={String((entry as { project: string }).project)} onChange={(event) => change(index, { project: event.target.value })}><option value="">Choose a project</option>{projects.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}</select> : <input aria-label={`${field.label} place ${index + 1}`} value={entry && typeof entry === "object" && "label" in entry ? String((entry as { label: string }).label) : ""} onChange={(event) => change(index, { label: event.target.value })} />}<button type="button" className="link" onClick={() => update(entries.filter((_, i) => i !== index))}>Remove</button></div>;
    })}<button type="button" className="button" onClick={() => update([...entries, projects.length ? { project: "" } : { label: "" }])}>Add place</button>{field.hint && <p className="field-hint">{field.hint}</p>}{error && <span className="error-text" role="alert">{error}</span>}</div>;
  }
  if (field.kind === "select") return <Field label={field.label}>{control(<select value={String(current ?? "")} onChange={(event) => update(event.target.value)}>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>)}</Field>;
  const type = field.kind === "email" || field.kind === "url" || field.kind === "date" ? field.kind : "text";
  const isArea = field.kind === "textarea";
  return <Field label={field.label} hint={field.hint}>{control(isArea ? <textarea rows={4} value={String(current ?? "")} onChange={(event) => update(event.target.value)} /> : <input type={type} inputMode={field.kind === "month" ? "numeric" : undefined} placeholder={field.kind === "month" ? "YYYY or YYYY-MM" : undefined} value={String(current ?? "")} onChange={(event) => update(event.target.value)} />)}</Field>;
}
