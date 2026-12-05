import { useEffect, useState, type FormEvent } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { api, type Me } from "./api";
import { ConfirmDialog, Field, Notice, PageHeader, formatTime, message, useLoad } from "./ui";

/** Shown right after an email-link sign-in: add a passkey for this device, or skip. */
export function AddDevice({ onDone }: { onDone: () => void }) {
  const [device, setDevice] = useState(() => guessDevice());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { document.title = "Add this device — Portfolio dashboard"; }, []);
  async function add(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null);
    try { await registerPasskey(device); onDone(); }
    catch (failure) { setError(failure instanceof Error && failure.name === "NotAllowedError" ? "The passkey prompt was cancelled. Try again, or choose Not now." : message(failure)); }
    finally { setBusy(false); }
  }
  return (
    <main className="signin">
      <p className="eyebrow">Portfolio dashboard</p>
      <h1>Add this device</h1>
      {error && <Notice tone="error">{error}</Notice>}
      <form className="stack" onSubmit={add}>
        <p className="muted">Next time, sign in with one button and your fingerprint, face or PIN instead of an email link.</p>
        <Field label="Name this device" hint="Shown in your passkey list, e.g. “MacBook Touch ID”."><input maxLength={60} value={device} onChange={(event) => setDevice(event.target.value)} /></Field>
        <button className="button button--primary" disabled={busy}>Add passkey</button>
        <button type="button" className="link" onClick={onDone}>Not now</button>
      </form>
    </main>
  );
}

function guessDevice(): string {
  const agent = navigator.userAgent;
  const system = /iPhone|iPad/.test(agent) ? "iPhone or iPad" : /Android/.test(agent) ? "Android" : /Mac/.test(agent) ? "Mac" : /Windows/.test(agent) ? "Windows" : /Linux/.test(agent) ? "Linux" : "This device";
  return system;
}

async function registerPasskey(deviceName: string): Promise<void> {
  const optionsJSON = await api<Parameters<typeof startRegistration>[0]["optionsJSON"]>("POST", "/auth/passkeys/register/options", {});
  await api("POST", "/auth/passkeys/register/verify", { response: await startRegistration({ optionsJSON }), deviceName: deviceName.trim() || "This device" });
}

export function AccountPage({ onSignedOut }: { onSignedOut: () => void }) {
  const me = useLoad(() => api<Me>("GET", "/auth/me"), [], onSignedOut);
  const [device, setDevice] = useState("");
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  if (me.error) return <Notice tone="error">{me.error}</Notice>;
  if (!me.data) return <p className="muted">Loading…</p>;

  async function add() {
    setNotice(null);
    try {
      await registerPasskey(device);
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
      {me.data.method === "magic_link" && <Notice>You signed in with an email link. Add a passkey on this device for one-button, phishing-resistant sign-in.</Notice>}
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
      <AgentTokens onSignedOut={onSignedOut} />
    </section>
  );
}

type AgentToken = { id: string; name: string; scopes: string[]; createdAt: string; lastUsedAt: string | null; revokedAt: string | null };
const SCOPE_LABELS: Record<string, string> = { "content:read": "Read content", "drafts:write": "Save drafts" };

/**
 * Agent tokens (D1.1): let an AI agent such as Claude Code read the content and save drafts over MCP. A token can
 * never publish, delete, upload, change settings or sign in; the owner reviews every draft.
 */
function AgentTokens({ onSignedOut }: { onSignedOut: () => void }) {
  const tokens = useLoad(() => api<AgentToken[]>("GET", "/admin/agent-tokens"), [], onSignedOut);
  const [name, setName] = useState("");
  const [canWrite, setCanWrite] = useState(true);
  const [created, setCreated] = useState<{ name: string; token: string } | null>(null);
  const [revoking, setRevoking] = useState<AgentToken | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endpoint = `${location.origin}/api/mcp`;

  async function create(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const result = await api<{ name: string; token: string }>("POST", "/admin/agent-tokens", { name: name.trim(), scopes: canWrite ? ["content:read", "drafts:write"] : ["content:read"] });
      setCreated(result); setName(""); tokens.reload();
    } catch (failure) { setError(message(failure)); }
  }
  async function revoke() {
    if (!revoking) return;
    try { await api("DELETE", `/admin/agent-tokens/${encodeURIComponent(revoking.id)}`); setRevoking(null); tokens.reload(); }
    catch (failure) { setError(message(failure)); setRevoking(null); }
  }
  const active = (tokens.data ?? []).filter((token) => !token.revokedAt);
  const command = created ? `claude mcp add --transport http portfolio ${endpoint} --header "Authorization: Bearer ${created.token}"` : "";

  return (
    <>
      <h2 className="subhead">Agent tokens</h2>
      <p className="muted">Let an AI agent (for example Claude Code on your laptop) read your content and save <strong>drafts</strong>. It cannot publish, delete, upload or change settings: you review every draft here first. See the guide in docs/dashboard/AGENT_DRAFTS.md.</p>
      {error && <Notice tone="error">{error}</Notice>}
      {tokens.error && <Notice tone="error">{tokens.error}</Notice>}
      {created && (
        <div className="panel" role="status">
          <p><strong>Token “{created.name}” created. Copy it now: it is not shown again.</strong></p>
          <label className="field-label" htmlFor="new-token">Token</label>
          <input id="new-token" className="input code" readOnly value={created.token} onFocus={(event) => event.target.select()} />
          <label className="field-label" htmlFor="new-token-command">Connect Claude Code (run in a terminal)</label>
          <textarea id="new-token-command" className="code" rows={3} readOnly value={command} onFocus={(event) => event.target.select()} />
          <div className="panel-actions">
            <button type="button" className="button" onClick={() => void navigator.clipboard?.writeText(command)}>Copy command</button>
            <button type="button" className="link" onClick={() => setCreated(null)}>Done, hide it</button>
          </div>
        </div>
      )}
      {active.length > 0 && (
        <table className="table">
          <thead><tr><th>Name</th><th>Can</th><th>Created</th><th>Last used</th><th /></tr></thead>
          <tbody>{active.map((token) => (
            <tr key={token.id}><td>{token.name}</td><td>{token.scopes.map((scope) => SCOPE_LABELS[scope] ?? scope).join(", ")}</td><td>{formatTime(token.createdAt)}</td><td>{token.lastUsedAt ? formatTime(token.lastUsedAt) : "Never"}</td>
              <td><button className="link" onClick={() => setRevoking(token)}>Revoke</button></td></tr>
          ))}</tbody>
        </table>
      )}
      {tokens.data && active.length === 0 && !created && <p className="muted">No agent tokens yet.</p>}
      <form className="inline-form" onSubmit={create}>
        <Field label="New agent token" hint="Name it after where it is used, e.g. “Claude Code on my laptop”."><input placeholder="Token name" maxLength={60} required value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <label className="check"><input type="checkbox" checked={canWrite} onChange={(event) => setCanWrite(event.target.checked)} />Can save drafts (off: read only)</label>
        <button className="button">Create token</button>
      </form>
      <ConfirmDialog open={revoking !== null} title={`Revoke “${revoking?.name ?? ""}”?`} confirmLabel="Revoke token" onConfirm={() => void revoke()} onCancel={() => setRevoking(null)}>
        <p>The agent using it stops working at once. Drafts it already saved stay for your review.</p>
      </ConfirmDialog>
    </>
  );
}
