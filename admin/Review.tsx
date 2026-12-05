import { useState } from "react";
import type { AgentNote } from "./api";
import { humanize } from "./forms/spec.ts";
import { ago } from "./ui";

// Review of an agent's draft (dashboardTaskList.md D2.2): each changed part shows what the site has now next to the
// draft, with the changed lines marked. The owner keeps a part, jumps to it to edit, or discards it (the part goes
// back to the published version as an unsaved change). The agent's summary and sources are shown on top.

export type Part = { id: string; label: string; path: readonly (string | number)[]; tab?: string };
type Json = unknown;

const same = (first: Json, second: Json) => JSON.stringify(first ?? null) === JSON.stringify(second ?? null);
export const at = (value: Json, path: readonly (string | number)[]): Json => path.reduce<Json>((current, key) => (current && typeof current === "object" ? (current as Record<string, Json>)[key as string] : undefined), value);

/** Returns `value` with `path` set to `next` (removed when `next` is undefined); copies along the path only. */
export function setAt(value: Json, path: readonly (string | number)[], next: Json): Json {
  if (path.length === 0) return next;
  const [head, ...rest] = path;
  const container: Record<string | number, Json> = Array.isArray(value) ? [...value] as never : { ...(value as Record<string, Json> ?? {}) };
  const child = setAt(container[head!], rest, next);
  if (child === undefined && !Array.isArray(container)) delete container[head!]; else container[head!] = child;
  return container;
}

/** A value as readable lines (no JSON punctuation), so the owner compares words, not brackets. */
export function toLines(value: Json, indent = ""): string[] {
  if (value === undefined || value === null || value === "") return [];
  if (typeof value !== "object") return String(value).split("\n").map((line) => indent + line);
  if (Array.isArray(value)) return value.flatMap((item) => {
    const lines = toLines(item, `${indent}  `);
    return lines.length ? [`${indent}• ${lines[0]!.trimStart()}`, ...lines.slice(1)] : [];
  });
  return Object.entries(value).flatMap(([key, child]) => {
    if (child === undefined || child === null || child === "") return [];
    if (typeof child !== "object") return [`${indent}${humanize(key)}: ${String(child)}`];
    const lines = toLines(child, `${indent}  `);
    return lines.length ? [`${indent}${humanize(key)}:`, ...lines] : [];
  });
}

/** The parts that differ between the published and the current value. */
export const changedParts = (parts: readonly Part[], published: Json, current: Json) => parts.filter((part) => !same(at(published, part.path), at(current, part.path)));

function Lines({ lines, other, mark }: { lines: string[]; other: Set<string>; mark: "del" | "ins" }) {
  if (!lines.length) return <p className="muted review-empty">{mark === "del" ? "Not on the site" : "Empty: left off the site"}</p>;
  const Tag = mark;
  return <div className="review-lines">{lines.map((line, index) => other.has(line) ? <div key={index}>{line}</div> : <div key={index}><Tag>{line}</Tag></div>)}</div>;
}

export function ReviewPanel({ note, parts, published, current, dirty, onRevert, onEdit, onDone }: {
  note: NonNullable<AgentNote>; parts: readonly Part[]; published: Json; current: Json; dirty: boolean;
  onRevert: (part: Part) => void; onEdit?: (part: Part) => void; onDone: () => Promise<void>;
}) {
  const [kept, setKept] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const changed = changedParts(parts, published, current);
  return (
    <section className="panel review" aria-labelledby="review-title">
      <h2 id="review-title" className="review-title">{`Review the agent's draft (${changed.length} ${changed.length === 1 ? "part" : "parts"} changed)`}</h2>
      <p className="muted">{`Drafted by “${note.agent}” ${ago(note.updatedAt)}. Nothing is on the site until you publish.`}</p>
      {note.summary && <p className="review-summary">{note.summary}</p>}
      <details className="review-sources">
        <summary>{`Sources the agent read (${note.sources.length})`}</summary>
        <ul>{note.sources.map((source, index) => (
          <li key={index}>
            {source.file && <code>{source.file}</code>}{source.commit && <> at <code>{source.commit.slice(0, 12)}</code></>}
            {source.url && <a href={source.url} target="_blank" rel="noopener noreferrer">{source.url}</a>}{source.note && <span className="muted"> — {source.note}</span>}
          </li>
        ))}</ul>
      </details>
      {changed.length === 0 && <p className="muted">No differences from the site left.</p>}
      <ol className="review-parts">
        {changed.map((part) => {
          const before = toLines(at(published, part.path));
          const after = toLines(at(current, part.path));
          return (
            <li key={part.id} className="review-part">
              <h3>{part.label}{kept.has(part.id) && <span className="tab-badge">kept</span>}</h3>
              <div className="review-columns">
                <div><p className="field-label">On the site now</p><Lines lines={before} other={new Set(after)} mark="del" /></div>
                <div><p className="field-label">Draft</p><Lines lines={after} other={new Set(before)} mark="ins" /></div>
              </div>
              <div className="panel-actions">
                <button type="button" className="button button--small" aria-pressed={kept.has(part.id)} onClick={() => setKept(new Set(kept).add(part.id))}>Keep</button>
                {onEdit && part.tab && <button type="button" className="button button--small" onClick={() => onEdit(part)}>Edit</button>}
                <button type="button" className="button button--small" onClick={() => onRevert(part)} aria-label={`Discard this part: ${part.label}`}>Discard this part</button>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="panel-actions">
        <button type="button" className="button" disabled={dirty || busy} onClick={async () => { setBusy(true); try { await onDone(); } finally { setBusy(false); } }}>Done reviewing</button>
        <span className="muted">{dirty ? "Save draft first: discarded parts are unsaved changes." : "Clears the agent's note and sources; the draft stays until you publish or discard it."}</span>
      </div>
    </section>
  );
}
