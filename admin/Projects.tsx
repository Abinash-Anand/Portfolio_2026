import { useState, type FormEvent } from "react";
import { api, type Overview, type ProjectSummary } from "./api";
import { AgentBadge, Field, Notice, PageHeader, go, message } from "./ui";

export function statusLabel(project: { published: boolean; hasDraft: boolean }) {
  if (!project.published) return "Not published";
  return project.hasDraft ? "Unpublished changes" : "Published";
}

export function ProjectsPage({ overview, reload }: { overview: Overview; reload: () => void }) {
  const [creating, setCreating] = useState(false);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const projects = overview.projects;

  async function act(action: () => Promise<unknown>) {
    setError(null);
    try { await action(); reload(); } catch (failure) { setError(message(failure)); }
  }
  const move = (index: number, delta: number) => act(() => {
    const order = projects.map((project) => project.slug);
    [order[index], order[index + delta]] = [order[index + delta], order[index]];
    return api("PUT", "/admin/projects-order", { slugs: order });
  });
  const toggle = (project: ProjectSummary) => act(() => api("PATCH", `/admin/projects/${encodeURIComponent(project.slug)}`, { visible: !project.visible }));
  const create = (event: FormEvent) => {
    event.preventDefault();
    void act(async () => {
      await api("POST", "/admin/projects", { slug: slug.trim(), title: title.trim() });
      go(`projects/${encodeURIComponent(slug.trim())}`);
    });
  };

  return (
    <section>
      <PageHeader eyebrow="Content" title="Projects" actions={<button className="button" onClick={() => setCreating((value) => !value)}>{creating ? "Cancel" : "New project"}</button>} />
      {error && <Notice tone="error">{error}</Notice>}
      {creating && (
        <form className="inline-form" onSubmit={create}>
          <Field label="Title"><input required value={title} onChange={(event) => { setTitle(event.target.value); if (!slug || slug === slugify(title)) setSlug(slugify(event.target.value)); }} /></Field>
          <Field label="Slug" hint={`Becomes /projects/${slug || "slug"}. It cannot change later.`}><input required pattern="[a-z0-9][a-z0-9._-]*" value={slug} onChange={(event) => setSlug(event.target.value)} /></Field>
          <button className="button button--primary">Create draft</button>
        </form>
      )}
      <ol className="rows rows--projects">
        {projects.map((project, index) => (
          <li key={project.slug} className="row">
            <span className="row-order">
              <button className="icon" aria-label={`Move ${project.title} up`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
              <button className="icon" aria-label={`Move ${project.title} down`} disabled={index === projects.length - 1} onClick={() => move(index, 1)}>↓</button>
            </span>
            <a className="row-title" href={`#/projects/${encodeURIComponent(project.slug)}`}>{project.title}<small>/projects/{project.slug}</small><AgentBadge draft={project.agentDraft} /></a>
            <span className={`status status--${project.published ? (project.hasDraft ? "draft" : "live") : "new"}`}>{statusLabel(project)}</span>
            {!project.hasSummary && <span className="status status--new">Incomplete: not shown on the site</span>}
            <label className="toggle"><input type="checkbox" checked={project.visible} onChange={() => toggle(project)} /> Shown on site</label>
          </li>
        ))}
        {projects.length === 0 && <li className="row muted">No projects yet.</li>}
      </ol>
      <p className="muted">Order, visibility and new projects reach the public site when you publish.</p>
    </section>
  );
}

const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
