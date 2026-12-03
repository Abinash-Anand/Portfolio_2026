import { useEffect, useState, type FormEvent } from "react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { api } from "./api";
import { Field, Notice, message } from "./ui";

type Status = { setupRequired: boolean; setupAvailable: boolean };

/** Passkey sign-in, with a one-time email code as the backup, and first-time passkey setup. */
export function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [mode, setMode] = useState<"passkey" | "code" | "setup">("passkey");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [token, setToken] = useState("");
  const [device, setDevice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Status>("GET", "/auth/status").then((value) => { setStatus(value); if (value.setupRequired) setMode("setup"); }, (failure) => setError(message(failure)));
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError(null);
    try { await action(); } catch (failure) { setError(failure instanceof Error && failure.name === "NotAllowedError" ? "Passkey prompt was cancelled or timed out." : message(failure)); }
    finally { setBusy(false); }
  }

  const passkey = () => run(async () => {
    const optionsJSON = await api<Parameters<typeof startAuthentication>[0]["optionsJSON"]>("POST", "/auth/passkeys/login/options", {});
    await api("POST", "/auth/passkeys/login/verify", { response: await startAuthentication({ optionsJSON }) });
    onSignedIn();
  });
  const requestCode = (event: FormEvent) => { event.preventDefault(); void run(async () => { await api("POST", "/auth/email-code/request", { email }); setCodeSent(true); }); };
  const verifyCode = (event: FormEvent) => { event.preventDefault(); void run(async () => { await api("POST", "/auth/email-code/verify", { email, code: code.trim() }); onSignedIn(); }); };
  const setup = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const headers = { "x-setup-token": token.trim() };
      const optionsJSON = await api<Parameters<typeof startRegistration>[0]["optionsJSON"]>("POST", "/auth/passkeys/register/options", {}, headers);
      await api("POST", "/auth/passkeys/register/verify", { response: await startRegistration({ optionsJSON }), deviceName: device.trim() || "This device" }, headers);
      onSignedIn();
    });
  };

  return (
    <main className="signin">
      <p className="eyebrow">Portfolio</p>
      <h1>{mode === "setup" ? "Set up your passkey" : "Sign in"}</h1>
      {error && <Notice tone="error">{error}</Notice>}
      {mode === "passkey" && (
        <div className="stack">
          <button className="button button--primary" onClick={passkey} disabled={busy}>Sign in with passkey</button>
          <button className="link" onClick={() => setMode("code")}>Use a one-time email code instead</button>
          {status?.setupAvailable && <button className="link" onClick={() => setMode("setup")}>First time here? Set up your passkey</button>}
        </div>
      )}
      {mode === "code" && (
        <div className="stack">
          {!codeSent ? (
            <form className="stack" onSubmit={requestCode}>
              <Field label="Email"><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
              <button className="button button--primary" disabled={busy}>Email me a code</button>
            </form>
          ) : (
            <form className="stack" onSubmit={verifyCode}>
              <Notice>If that address may sign in, a 6-digit code is on its way. It expires in 10 minutes.</Notice>
              <Field label="Code"><input inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value)} /></Field>
              <button className="button button--primary" disabled={busy}>Sign in</button>
            </form>
          )}
          <button className="link" onClick={() => { setMode("passkey"); setCodeSent(false); }}>Back to passkey sign-in</button>
        </div>
      )}
      {mode === "setup" && (
        status?.setupAvailable === false ? <Notice tone="error">Setup is closed. Set ADMIN_SETUP_TOKEN on the API to enrol the first passkey.</Notice> : (
          <form className="stack" onSubmit={setup}>
            <p className="muted">Paste the setup token from the API's environment, then create a passkey with Face ID, Touch ID, Windows Hello or a security key. The token stops working once a passkey exists.</p>
            <Field label="Setup token"><input type="password" autoComplete="off" required value={token} onChange={(event) => setToken(event.target.value)} /></Field>
            <Field label="Name this device" hint="Shown in your passkey list, e.g. “MacBook Touch ID”."><input maxLength={60} value={device} onChange={(event) => setDevice(event.target.value)} /></Field>
            <button className="button button--primary" disabled={busy}>Create passkey</button>
            {!status?.setupRequired && <button type="button" className="link" onClick={() => setMode("passkey")}>Back to sign-in</button>}
          </form>
        )
      )}
    </main>
  );
}
