import { useEffect, useState, type ChangeEvent } from "react";
import { api, SignedOut, type Overview } from "./api";
import { SignIn } from "./SignIn";
import { ProjectsPage } from "./Projects";
import { ProjectEditor } from "./ProjectEditor";
import { SectionEditor, SitePage } from "./Site";
import { PublishPage } from "./Publish";
import { EventEditor, EventsPage } from "./Events";
import { DesignPage } from "./Design";
import { PageEditor, PagesList } from "./PagesEditor";
import { AccountPage, AddDevice } from "./Account";
import { Notice, PageHeader, message, useHashRoute } from "./ui";

export function Dashboard() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  // After an email-link sign-in, offer to add this device's passkey once (the first passkey is always added this way).
  const [offerDevice, setOfferDevice] = useState(false);
  useEffect(() => { api<{ signedIn: boolean }>("GET", "/auth/status").then((status) => setSignedIn(status.signedIn), () => setSignedIn(false)); }, []);
  if (signedIn === null) return <p className="muted center">Loading…</p>;
  if (!signedIn) return <SignIn onSignedIn={(method) => { setOfferDevice(method === "magic_link"); setSignedIn(true); }} />;
  if (offerDevice) return <AddDevice onDone={() => setOfferDevice(false)} />;
  // Already signed in: a sign-in link opened here is not needed; drop its token from the address bar and history.
  if (location.hash.startsWith("#/link")) history.replaceState(null, "", `${location.pathname}#/`);
  return <Shell onSignedOut={() => { setOfferDevice(false); setSignedIn(false); }} />;
}

function Shell({ onSignedOut }: { onSignedOut: () => void }) {
  const route = useHashRoute();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = () => api<Overview>("GET", "/admin/overview").then(setOverview, (failure) => { if (failure instanceof SignedOut) onSignedOut(); else setError(message(failure)); });
  useEffect(() => { void refresh(); }, [route.join("/")]);   // eslint-disable-line react-hooks/exhaustive-deps

  const [page, param] = route;
  const current = page ?? "projects";
  const nav = [["projects", "Projects"], ["events", "Events"], ["site", "Site content"], ["design", "Design"], ["pages", "Pages"], ["publish", "Publish"], ["account", "Account"]] as const;

  let content;
  if (error) content = <Notice tone="error">{error}</Notice>;
  else if (!overview) content = <p className="muted">Loading…</p>;
  else if (!overview.initialized && current !== "account") content = <ImportPanel onImported={refresh} />;
  else if (current === "projects" && param) content = <ProjectEditor key={param} slug={param} overview={overview} onSignedOut={onSignedOut} onChanged={refresh} />;
  else if (current === "events" && param) content = <EventEditor key={param} slug={param} overview={overview} onSignedOut={onSignedOut} onChanged={refresh} />;
  else if (current === "events") content = <EventsPage onSignedOut={onSignedOut} />;
  else if (current === "design") content = <DesignPage onSignedOut={onSignedOut} onChanged={refresh} />;
  else if (current === "pages" && param) content = <PageEditor key={param} id={param} onSignedOut={onSignedOut} onChanged={refresh} />;
  else if (current === "pages") content = <PagesList onSignedOut={onSignedOut} />;
  else if (current === "site" && param) content = <SectionEditor key={param} sectionKey={param} overview={overview} onSignedOut={onSignedOut} onChanged={refresh} />;
  else if (current === "site") content = <SitePage overview={overview} />;
  else if (current === "publish") content = <PublishPage overview={overview} onSignedOut={onSignedOut} onChanged={refresh} />;
  else if (current === "account") content = <AccountPage onSignedOut={onSignedOut} />;
  else content = <ProjectsPage overview={overview} reload={refresh} />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <p className="brand">Portfolio<span>Dashboard</span></p>
        <nav aria-label="Dashboard">
          {nav.map(([key, label]) => <a key={key} href={`#/${key}`} className={current === key ? "active" : ""} aria-current={current === key ? "page" : undefined}>{label}{key === "publish" && overview?.pendingChanges ? <b>{overview.pendingChanges}</b> : null}</a>)}
        </nav>
        <a className="sidebar-link" href="/admin/preview.html" target="_blank" rel="noopener">Preview drafts ↗</a>
        <a className="sidebar-link" href="/" target="_blank" rel="noopener">Live site ↗</a>
      </aside>
      <main className="content">{content}</main>
    </div>
  );
}

/** First run: load the current site content (this repository's portfolio.json) into the dashboard. */
function ImportPanel({ onImported }: { onImported: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true); setError(null);
    try {
      await api("POST", "/admin/import", JSON.parse(await file.text()));
      await api("POST", "/admin/publish");
      onImported();
    } catch (failure) { setError(message(failure)); }
    finally { setBusy(false); event.target.value = ""; }
  }
  return (
    <section>
      <PageHeader eyebrow="Welcome" title="Import your current site" />
      <p>Choose the <code>portfolio.json</code> file from your Portfolio_2026 folder. Everything in it — site copy and every project — becomes editable here, and is published once so the site build can read it.</p>
      {error && <Notice tone="error">{error}</Notice>}
      <label className="button button--primary file-button">{busy ? "Importing…" : "Choose portfolio.json"}<input type="file" accept="application/json,.json" onChange={choose} disabled={busy} /></label>
    </section>
  );
}
