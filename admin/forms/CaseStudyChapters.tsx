import { Field } from "../ui";

const CHAPTERS = [
  ["overview", "Overview"], ["context", "Context"], ["problem", "Problem"],
  ["role", "Role"], ["architecture", "Architecture"], ["implementation", "Implementation"],
] as const;
type Content = Record<string, unknown>;
const record = (value: unknown): Content => value && typeof value === "object" && !Array.isArray(value) ? value as Content : {};
const text = (value: unknown) => typeof value === "string" ? value : "";
const paragraphs = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

export function CaseStudyChapters({ slug, value, onChange }: { slug: string; value: Content | null; onChange: (value: Content | null) => void }) {
  if (!value) return <div className="case-study-start">
    <p className="muted">Add editable chapters for the case study. Each chapter can have a heading and one or more paragraphs.</p>
    <button type="button" className="button" onClick={() => onChange({ projectSlug: slug })}>Start structured chapters</button>
  </div>;

  const setChapter = (key: string, next: Content | null) => {
    const copy = { ...value };
    if (next) copy[key] = next; else delete copy[key];
    onChange(copy);
  };
  const available = CHAPTERS.filter(([key]) => !(key in value));

  return <div className="case-study-chapters">
    {CHAPTERS.filter(([key]) => key in value).map(([key, label]) => {
      const chapter = record(value[key]);
      const lines = paragraphs(chapter.paragraphs);
      return <fieldset className="panel case-study-chapter" key={key}>
        <legend>{label}</legend>
        <div className="panel-actions"><span className="muted">Case-study chapter</span><button type="button" className="link" onClick={() => setChapter(key, null)}>Remove chapter</button></div>
        <Field label="Heading (optional)"><input value={text(chapter.title)} onChange={(event) => {
          const next = { ...chapter };
          if (event.target.value.trim()) next.title = event.target.value; else delete next.title;
          setChapter(key, next);
        }} /></Field>
        <Field label="Paragraphs" hint="One paragraph per line."><textarea rows={Math.min(10, Math.max(4, lines.length + 1))} value={lines.join("\n")} onChange={(event) => setChapter(key, { ...chapter, paragraphs: event.target.value.split("\n") })} /></Field>
      </fieldset>;
    })}
    {available.length > 0 && <div className="case-study-add">{available.map(([key, label]) => <button type="button" className="button" key={key} onClick={() => setChapter(key, { paragraphs: [""] })}>Add {label.toLowerCase()}</button>)}</div>}
  </div>;
}
