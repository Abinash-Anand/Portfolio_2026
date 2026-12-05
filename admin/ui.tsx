import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ApiError, SignedOut } from "./api";

export function useHashRoute(): string[] {
  const read = () => window.location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
export const go = (path: string) => { window.location.hash = `#/${path}`; };

/** Warns before leaving a screen with unsaved changes (closing the tab or following a dashboard link). */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    const click = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href^='#/']");
      if (link && !confirm("You have unsaved changes. Leave without saving?")) { event.preventDefault(); event.stopPropagation(); }
    };
    addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => { removeEventListener("beforeunload", unload); document.removeEventListener("click", click, true); };
  }, [dirty]);
}

/** Loads data, exposes reload, and turns a lost session into the sign-in screen. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[], onSignedOut: () => void) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  // Only the newest load may set state: an older response (StrictMode's double effect, a quick reload) arriving late
  // would otherwise replace data the screen has already started editing.
  const latest = useRef(0);
  const run = useCallback(() => {
    const id = ++latest.current;
    setState((current) => ({ ...current, loading: true }));
    load().then((data) => { if (id === latest.current) setState({ data, loading: false }); }, (error) => {
      if (id !== latest.current) return;
      if (error instanceof SignedOut) onSignedOut();
      setState({ error: message(error), loading: false });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(run, [run]);
  return { ...state, reload: run };
}

export function message(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return "Something went wrong";
}

/**
 * Never lose typing (D6.1): while a form has unsaved edits they are kept in this browser, and after a reload, a crash
 * or a closed tab the editor offers them back. Saving or discarding clears the copy. Browser storage may be missing
 * (private mode, blocked site data): then the editor simply works without it.
 */
type Backup<T> = { value: T; savedAt: string; version: number | undefined };
export function useUnsavedBackup<T>(id: string, value: T | null, dirty: boolean, version: number | undefined) {
  const storageKey = `portfolio-dashboard:unsaved:${id}`;
  const [offer, setOffer] = useState<Backup<T> | null>(null);
  const loaded = version !== undefined;
  useEffect(() => {
    if (!loaded) return;
    try {
      const raw = localStorage.getItem(storageKey);
      const backup = raw ? (JSON.parse(raw) as Backup<T>) : null;
      setOffer(backup && JSON.stringify(backup.value) !== JSON.stringify(value) ? backup : null);
    } catch { setOffer(null); }
    // Offer once, when the item has loaded; later edits write the copy but do not re-offer it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, loaded]);
  useEffect(() => {
    if (!dirty || value === null) return;
    const timer = setTimeout(() => { try { localStorage.setItem(storageKey, JSON.stringify({ value, savedAt: new Date().toISOString(), version })); } catch { /* storage unavailable */ } }, 300);
    return () => clearTimeout(timer);
  }, [dirty, value, storageKey, version]);
  const clear = useCallback(() => { try { localStorage.removeItem(storageKey); } catch { /* storage unavailable */ } setOffer(null); }, [storageKey]);
  return { offer, clear, dismiss: () => setOffer(null) };
}

export function RestoreUnsaved<T>({ backup, version, onRestore, onDiscard }: { backup: Backup<T> | null; version: number; onRestore: (value: T) => void; onDiscard: () => void }) {
  if (!backup) return null;
  return (
    <div className="notice notice--info restore" role="status">
      <p>{`You have edits from ${formatTime(backup.savedAt)} that were never saved (the page was reloaded or closed).`}
        {backup.version !== undefined && backup.version !== version && " The draft has been saved again since; restoring puts your older edits in the form, and nothing is saved until you press Save draft."}</p>
      <div className="panel-actions">
        <button type="button" className="button button--primary" onClick={() => onRestore(backup.value)}>Restore my edits</button>
        <button type="button" className="button" onClick={onDiscard}>Discard them</button>
      </div>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "ok"; children: ReactNode }) {
  return <p className={`notice notice--${tone}`} role={tone === "error" ? "alert" : "status"}>{children}</p>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>;
}

export function PageHeader({ eyebrow, title, actions }: { eyebrow: string; title: string; actions?: ReactNode }) {
  return <header className="page-header"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div>{actions && <div className="page-actions">{actions}</div>}</header>;
}

export const formatTime = (value: string | null) => value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

/** "just now", "5 min ago", "2 h ago", "3 days ago". */
export function ago(value: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

/** Marks an item whose draft an agent wrote and the owner has not reviewed yet (D2.1). */
export function AgentBadge({ draft }: { draft?: { agent: string; updatedAt: string } | null }) {
  return draft ? <small className="agent-badge">{`Draft by agent “${draft.agent}” · ${ago(draft.updatedAt)} · review before publishing`}</small> : null;
}

/**
 * An in-page confirmation (a modal <dialog>: focus stays inside, Escape cancels) in place of the browser's confirm and
 * prompt boxes, which can be blocked and cannot explain much. `actions` are extra choices, e.g. "Hide instead".
 */
export function ConfirmDialog({ open, title, children, confirmLabel, busy, onConfirm, onCancel, actions }: {
  open: boolean; title: string; children: ReactNode; confirmLabel: string; busy?: boolean; onConfirm: () => void; onCancel: () => void; actions?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className="confirm" aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onCancel(); }}>
      <h2 id={titleId}>{title}</h2>
      <div className="confirm-body">{children}</div>
      <div className="confirm-actions">
        <button type="button" className="button" onClick={onCancel} autoFocus>Cancel</button>
        {actions}
        <button type="button" className="button button--danger" onClick={onConfirm} disabled={busy}>{busy ? "Working…" : confirmLabel}</button>
      </div>
    </dialog>
  );
}

/** Names the parts of a tab that are empty, so the owner knows what a visitor will not see (D3.3, D4.1). */
export function EmptyParts({ parts }: { parts?: readonly { label: string; filled: boolean }[] }) {
  const empty = parts?.filter((entry) => !entry.filled).map((entry) => entry.label) ?? [];
  return empty.length ? <p className="tab-note">Empty, so left off the site: {empty.join(", ")}.</p> : null;
}

/**
 * Tabs (WAI-ARIA tabs pattern): arrow keys move between tabs, Home/End jump, the panel follows the selected tab.
 * `badges` add a short status after a tab's name (e.g. "2/3").
 */
export function Tabs({ label, tabs, selected, onSelect, children }: {
  label: string; tabs: readonly { id: string; title: string; badge?: string }[]; selected: string; onSelect: (id: string) => void; children: ReactNode;
}) {
  const base = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const move = (index: number) => {
    const tab = tabs[(index + tabs.length) % tabs.length]!;
    onSelect(tab.id);
    refs.current[tab.id]?.focus();
  };
  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tablist">
        {tabs.map((tab, index) => (
          <button key={tab.id} ref={(node) => { refs.current[tab.id] = node; }} type="button" role="tab" id={`${base}-tab-${tab.id}`} aria-controls={`${base}-panel`}
            aria-selected={tab.id === selected} tabIndex={tab.id === selected ? 0 : -1} className="tab" onClick={() => onSelect(tab.id)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") { event.preventDefault(); move(index + 1); }
              else if (event.key === "ArrowLeft") { event.preventDefault(); move(index - 1); }
              else if (event.key === "Home") { event.preventDefault(); move(0); }
              else if (event.key === "End") { event.preventDefault(); move(tabs.length - 1); }
            }}>
            {tab.title}{tab.badge && <span className="tab-badge">{tab.badge}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${selected}`} className="tabpanel">{children}</div>
    </div>
  );
}
