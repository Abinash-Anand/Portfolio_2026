import { useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { api, type Me } from "./api";
import { Field, Notice, PageHeader, formatTime, message, useLoad } from "./ui";

export function AccountPage({ onSignedOut }: { onSignedOut: () => void }) {
  const me = useLoad(() => api<Me>("GET", "/auth/me"), [], onSignedOut);
  const [device, setDevice] = useState("");
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  if (me.error) return <Notice tone="error">{me.error}</Notice>;
  if (!me.data) return <p className="muted">Loading…</p>;

  async function add() {
    setNotice(null);
    try {
      const optionsJSON = await api<Parameters<typeof startRegistration>[0]["optionsJSON"]>("POST", "/auth/passkeys/register/options", {});
      await api("POST", "/auth/passkeys/register/verify", { response: await startRegistration({ optionsJSON }), deviceName: device.trim() || "This device" });
      setDevice(""); setNotice({ tone: "ok", text: "Passkey added." }); me.reload();
    } catch (failure) { setNotice({ tone: "error", text: failure instanceof Error && failure.name === "NotAllowedError" ? "Passkey prompt was cancelled." : message(failure) }); }
  }
  async function remove(id: string, name: string) {
    if (!confirm(`Remove the passkey “${name}”?`)) return;
    try { await api("DELETE", `/auth/passkeys/${encodeURIComponent(id)}`); me.reload(); } catch (failure) { setNotice({ tone: "error", text: message(failure) }); }
  }
  async function signOut() {
    try { await api("POST", "/auth/logout"); } finally { onSignedOut(); }
  }

  return (
    <section>
      <PageHeader eyebrow="Account" title={me.data.email} actions={<button className="button" onClick={signOut}>Sign out</button>} />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {me.data.method === "email_code" && <Notice>You signed in with an email code. Add a passkey on this device for faster, phishing-resistant sign-in.</Notice>}
      <h2 className="subhead">Passkeys</h2>
      <table className="table">
        <thead><tr><th>Device</th><th>Added</th><th>Last used</th><th /></tr></thead>
        <tbody>{me.data.passkeys.map((passkey) => (
          <tr key={passkey.id}><td>{passkey.deviceName}{passkey.synced && <small>synced</small>}</td><td>{formatTime(passkey.createdAt)}</td><td>{formatTime(passkey.lastUsedAt)}</td>
            <td><button className="link" disabled={me.data!.passkeys.length <= 1} onClick={() => remove(passkey.id, passkey.deviceName)}>Remove</button></td></tr>
        ))}</tbody>
      </table>
      <div className="inline-form">
        <Field label="Add a passkey on this device"><input placeholder="Device name" maxLength={60} value={device} onChange={(event) => setDevice(event.target.value)} /></Field>
        <button className="button" onClick={add}>Add passkey</button>
      </div>
      <p className="muted">Keep at least two passkeys on different devices so losing one never locks you out. The email code always works as a backup.</p>
    </section>
  );
}
