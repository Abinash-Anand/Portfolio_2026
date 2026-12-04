import { useState } from "react";
import { api, type Overview, type PublishJob } from "./api";
import { Notice, PageHeader, formatTime, message, useLoad } from "./ui";

const STATE: Record<PublishJob["state"], string> = { published: "Published (no rebuild hook)", triggered: "Rebuild requested", built: "Picked up by the site build", failed: "Rebuild request failed" };

export function PublishPage({ overview, onSignedOut, onChanged }: { overview: Overview; onSignedOut: () => void; onChanged: () => void }) {
  const jobs = useLoad(() => api<PublishJob[]>("GET", "/admin/publish"), [], onSignedOut);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const drafts = [...overview.sections.filter((section) => section.hasDraft).map((section) => section.key), ...overview.documents.filter((document) => document.hasDraft).map((document) => `Site document: ${document.key}`), ...overview.projects.filter((project) => project.hasDraft || !project.published).map((project) => project.title), ...overview.events.filter((event) => event.hasDraft).map((event) => event.title)];

  async function run(path: string, success: string) {
    setBusy(true); setNotice(null);
    try {
      const job = await api<PublishJob>("POST", path);
      setNotice(job.state === "failed" ? { tone: "error", text: job.error ?? "Rebuild request failed." } : { tone: "ok", text: success });
      jobs.reload(); onChanged();
    } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
    finally { setBusy(false); }
  }

  return (
    <section>
      <PageHeader eyebrow="Publishing" title={overview.pendingChanges ? `${overview.pendingChanges} unpublished change${overview.pendingChanges === 1 ? "" : "s"}` : "Everything is published"}
        actions={<button className="button button--primary" disabled={busy} onClick={() => run("/admin/publish", "Published. The site rebuilds in about 2–3 minutes.")}>{busy ? "Publishing…" : "Publish site"}</button>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <p className="muted">Publishing checks the whole site first; if anything is invalid, nothing goes live and you see the exact field. Then the site rebuilds (about 2–3 minutes).</p>
      {drafts.length > 0 && <><h2 className="subhead">Waiting to go live</h2><ul className="plain">{drafts.map((item) => <li key={item}>{item}</li>)}</ul></>}
      <h2 className="subhead">History</h2>
      {jobs.error && <Notice tone="error">{jobs.error}</Notice>}
      <table className="table">
        <thead><tr><th>When</th><th>Status</th><th>Build fetched</th><th>Snapshot</th></tr></thead>
        <tbody>
          {(jobs.data ?? []).map((job) => (
            <tr key={job.id}><td>{formatTime(job.createdAt)}</td><td>{STATE[job.state]}{job.error && <small className="error-text">{job.error}</small>}</td><td>{formatTime(job.buildFetchedAt)}</td><td><code>{job.hash.slice(0, 10)}</code></td></tr>
          ))}
          {jobs.data?.length === 0 && <tr><td colSpan={4} className="muted">Nothing published yet.</td></tr>}
        </tbody>
      </table>
      {jobs.data?.[0]?.state === "failed" && <button className="button" disabled={busy} onClick={() => run("/admin/publish/redeploy", "Rebuild requested.")}>Retry rebuild</button>}
    </section>
  );
}
