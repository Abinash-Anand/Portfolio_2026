import { useEffect, useRef, useState, type FormEvent } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import { api } from "./api";
import { Field, Notice, message } from "./ui";

type Status = { passkeys: boolean };
type Mode = "start" | "email" | "sent" | "link";

const linkToken = () => /^#\/link\?token=([a-f0-9]{64})$/.exec(location.hash)?.[1] ?? null;
const titles: Record<Mode, string> = { start: "Sign in", email: "Sign in by email", sent: "Check your email", link: "Continue to your dashboard" };

/**
 * Signed-out dashboard: one Sign in button (passkey). Backup and first-time sign-in by an emailed link, which opens the
 * Continue page here; only pressing Continue uses the link, so mail scanners that open links sign nobody in.
 */
export function SignIn({ onSignedIn }: { onSignedIn: (method: "passkey" | "magic_link") => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [mode, setMode] = useState<Mode>(() => (linkToken() ? "link" : "start"));
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Each mode replaces the controls, so focus moves to the new view's first control (or its message), never to <body>.
  const focusTarget = useRef<HTMLElement | null>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    document.title = `${titles[mode]} — Portfolio dashboard`;
    if (firstRender.current) { firstRender.current = false; return; }
    focusTarget.current?.focus();
  }, [mode]);

  useEffect(() => {
    api<Status>("GET", "/auth/status").then(setStatus, (failure) => setError(message(failure)));
  }, []);
  // A link opened in a tab that already shows the dashboard only changes the hash.
  useEffect(() => {
    const onHash = () => { if (linkToken()) { setError(null); setMode("link"); } };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError(null);
    try { await action(); } catch (failure) { setError(failure instanceof Error && failure.name === "NotAllowedError" ? "The passkey prompt was cancelled or timed out. Try again, or use email instead." : message(failure)); }
    finally { setBusy(false); }
  }

  const passkey = () => run(async () => {
    const optionsJSON = await api<Parameters<typeof startAuthentication>[0]["optionsJSON"]>("POST", "/auth/passkeys/login/options", {});
    await api("POST", "/auth/passkeys/login/verify", { response: await startAuthentication({ optionsJSON }) });
    onSignedIn("passkey");
  });
  const requestLink = (event: FormEvent) => { event.preventDefault(); void run(async () => { await api("POST", "/auth/magic-link/request", { email }); setMode("sent"); }); };
  const useLink = () => run(async () => {
    await api("POST", "/auth/magic-link/verify", { token: linkToken() });
    history.replaceState(null, "", `${location.pathname}#/`);
    onSignedIn("magic_link");
  });

  return (
    <main className="signin">
      <p className="eyebrow">Portfolio dashboard</p>
      <h1>{mode === "link" ? titles.link : "Sign in"}</h1>
      {error && <Notice tone="error">{error}</Notice>}
      {mode === "start" && status?.passkeys === false && (
        <div className="stack">
          <Notice>No passkey yet. Sign in once with an email link, then add this device.</Notice>
          <button ref={(element) => { if (mode === "start") focusTarget.current = element; }} className="button button--primary" onClick={() => setMode("email")}>Sign in with an email link</button>
        </div>
      )}
      {mode === "start" && status?.passkeys !== false && (
        <div className="stack">
          <button ref={(element) => { if (mode === "start") focusTarget.current = element; }} className="button button--primary" onClick={passkey} disabled={busy || status === null}>Sign in</button>
          <p className="muted">Your device asks for your fingerprint, face or PIN.</p>
          <button className="link" onClick={() => setMode("email")}>Use email instead</button>
        </div>
      )}
      {mode === "email" && (
        <form className="stack" onSubmit={requestLink}>
          <Field label="Email"><input ref={(element) => { if (mode === "email") focusTarget.current = element; }} type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
          <button className="button button--primary" disabled={busy}>Email me a sign-in link</button>
          <button type="button" className="link" onClick={() => setMode("start")}>Back</button>
        </form>
      )}
      {mode === "sent" && (
        <div className="stack">
          <p ref={(element) => { if (mode === "sent") focusTarget.current = element; }} tabIndex={-1} className="notice notice--info" role="status">If that address can sign in, a link is on its way. It works once, for 15 minutes. Check your spam folder if it does not arrive.</p>
          <button className="link" onClick={() => setMode("start")}>Back</button>
        </div>
      )}
      {mode === "link" && (
        <div className="stack">
          <p className="muted">Press Continue to sign in on this device.</p>
          <button ref={(element) => { if (mode === "link") focusTarget.current = element; }} className="button button--primary" onClick={useLink} disabled={busy}>Continue</button>
          {error && <button className="link" onClick={() => { history.replaceState(null, "", `${location.pathname}#/`); setError(null); setMode("email"); }}>Request a new link</button>}
        </div>
      )}
    </main>
  );
}
