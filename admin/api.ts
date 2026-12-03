// Dashboard API client. Same-origin `/api` (Vite proxy in development, Vercel rewrite in production): cookies are
// first-party, and every write carries the double-submit CSRF header the API requires.

export class SignedOut extends Error {}
export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

function csrfToken(): string | undefined {
  return document.cookie.split("; ").map((pair) => pair.split("=")).find(([name]) => name === "csrf" || name === "__Host-csrf")?.[1];
}

export async function api<T = unknown>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const token = method === "GET" ? undefined : csrfToken();
  const response = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...(token ? { "x-csrf-token": token } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => undefined);
  if (response.status === 401 && !path.startsWith("/auth/")) throw new SignedOut();
  if (!response.ok) throw new ApiError(response.status, data?.detail ?? data?.title ?? `request failed (${response.status})`);
  return data as T;
}

export type PublishJob = { id: string; state: "published" | "triggered" | "built" | "failed"; hash: string; error: string | null; createdAt: string; buildFetchedAt: string | null };
export type ProjectSummary = { slug: string; title: string; visible: boolean; sortOrder: number; repositoryUrl: string | null; liveUrl: string | null; published: boolean; hasDraft: boolean; version: number };
export type Overview = { initialized: boolean; pendingChanges: number; sections: { key: string; published: boolean; hasDraft: boolean }[]; projects: ProjectSummary[]; latestPublish: PublishJob | null };
export type ProjectDetail = { slug: string; visible: boolean; sortOrder: number; repositoryUrl: string | null; liveUrl: string | null; published: Record<string, unknown> | null; draft: Record<string, unknown> | null; version: number };
export type Section = { key: string; published: unknown; draft: unknown; version: number };
export type Me = { email: string; method: "passkey" | "email_code"; expiresAt: string; passkeys: { id: string; deviceName: string; synced: boolean; createdAt: string; lastUsedAt: string | null }[] };
