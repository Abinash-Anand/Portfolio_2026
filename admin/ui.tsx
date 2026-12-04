import { useCallback, useEffect, useState, type ReactNode } from "react";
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

/** Loads data, exposes reload, and turns a lost session into the sign-in screen. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[], onSignedOut: () => void) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const run = useCallback(() => {
    setState((current) => ({ ...current, loading: true }));
    load().then((data) => setState({ data, loading: false }), (error) => {
      if (error instanceof SignedOut) onSignedOut();
      setState({ error: message(error), loading: false });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(run, [run]);
  return { ...state, reload: run };
}

/** Keep unsaved document edits from disappearing through dashboard navigation or a reload. */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#/"]');
      if (dirty && link && !confirm("You have unsaved changes. Leave this page and discard them?")) { event.preventDefault(); event.stopPropagation(); }
    };
    addEventListener("beforeunload", onLeave);
    document.addEventListener("click", onClick, true);
    return () => { removeEventListener("beforeunload", onLeave); document.removeEventListener("click", onClick, true); };
  }, [dirty]);
}

export function message(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return "Something went wrong";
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
