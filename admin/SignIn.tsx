import { useEffect, useState, type FormEvent } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import { api } from "./api";
import { Field, Notice, message } from "./ui";

type Status = { passkeys: boolean };
type Mode = "start" | "email" | "sent" | "link";

const linkToken = () => /^#\/link\?token=([a-f0-9]{64})$/.exec(location.hash)?.[1] ?? null;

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
      <h1>{mode === "link" ? "Continue to your dashboard" : "Sign in"}</h1>
      {error && <Notice tone="error">{error}</Notice>}
      {mode === "start" && (
        <div className="stack">
          {status?.passkeys === false && <Notice>No passkey yet. Sign in once with an email link, then add this device.</Notice>}
          <button className="button button--primary" onClick={passkey} disabled={busy || status?.passkeys === false}>Sign in</button>
          <p className="muted">Your device asks for your fingerprint, face or PIN.</p>
          <button className="link" onClick={() => setMode("email")}>Use email instead</button>
        </div>
      )}
      {mode === "email" && (
        <form className="stack" onSubmit={requestLink}>
          <Field label="Email"><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
          <button className="button button--primary" disabled={busy}>Email me a sign-in link</button>
          <button type="button" className="link" onClick={() => setMode("start")}>Back</button>
        </form>
      )}
      {mode === "sent" && (
        <div className="stack">
          <Notice>If that address can sign in, a link is on its way. It works once, for 15 minutes. Check your spam folder if it does not arrive.</Notice>
          <button className="link" onClick={() => setMode("start")}>Back</button>
        </div>
      )}
      {mode === "link" && (
        <div className="stack">
          <p className="muted">Press Continue to sign in on this device.</p>
          <button className="button button--primary" onClick={useLink} disabled={busy}>Continue</button>
          {error && <button className="link" onClick={() => { history.replaceState(null, "", `${location.pathname}#/`); setError(null); setMode("email"); }}>Request a new link</button>}
        </div>
      )}
    </main>
  );
}
