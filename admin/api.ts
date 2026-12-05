// Dashboard API client. Same-origin `/api` (Vite proxy in development, Vercel rewrite in production): cookies are
// first-party, and every write carries the double-submit CSRF header the API requires.

export class SignedOut extends Error {}
/** Shown when /api does not answer: the API is down, still starting, or not wired to this site yet. */
export const UNREACHABLE = "The dashboard can't reach its API. If you run it with Docker, check `docker compose ps` and `docker compose logs api` (a missing value in apps/api/.env stops the API); on the hosted site, the API must be deployed and /api routed to it.";

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

function csrfToken(): string | undefined {
  return document.cookie.split("; ").map((pair) => pair.split("=")).find(([name]) => name === "csrf" || name === "__Host-csrf")?.[1];
}

export async function api<T = unknown>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const token = method === "GET" ? undefined : csrfToken();
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...(token ? { "x-csrf-token": token } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      // A sleeping free-tier API can take ~30 s to wake; never wait forever.
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new ApiError(0, UNREACHABLE);
  }
  const data = await response.json().catch(() => undefined);
  if ([502, 503, 504].includes(response.status) || (response.status === 404 && data === undefined)) throw new ApiError(response.status, UNREACHABLE);
  if (response.status === 401 && !path.startsWith("/auth/")) throw new SignedOut();
  if (response.status === 429) throw new ApiError(429, "Too many requests in a short time. Wait a minute, then try again; nothing was lost.");
  if (!response.ok) throw new ApiError(response.status, data?.detail ?? data?.title ?? `request failed (${response.status})`);
  return data as T;
}

export type PublishJob = { id: string; state: "published" | "triggered" | "built" | "failed"; hash: string; error: string | null; createdAt: string; buildFetchedAt: string | null };
/** Set while an agent's draft waits for review (D2). */
export type AgentDraft = { agent: string; updatedAt: string } | null;
export type AgentNote = { agent: string; summary: string | null; sources: { file?: string; commit?: string; url?: string; note?: string }[]; updatedAt: string } | null;
export type ProjectSummary = { slug: string; title: string; visible: boolean; hasSummary: boolean; sortOrder: number; repositoryUrl: string | null; liveUrl: string | null; published: boolean; hasDraft: boolean; version: number; agentDraft?: AgentDraft };
export type Overview = { initialized: boolean; pendingChanges: number; sections: { key: string; published: boolean; hasDraft: boolean; agentDraft?: AgentDraft }[]; projects: ProjectSummary[]; experiences: { id: string; label: string }[]; latestPublish: PublishJob | null };
export type ProjectDetail = { slug: string; visible: boolean; sortOrder: number; repositoryUrl: string | null; liveUrl: string | null; published: Record<string, unknown> | null; draft: Record<string, unknown> | null; version: number; agentNote?: AgentNote };
export type Section = { key: string; published: unknown; draft: unknown; version: number; agentNote?: AgentNote };
export type Me = { email: string; method: "passkey" | "magic_link"; expiresAt: string; passkeys: { id: string; deviceName: string; synced: boolean; createdAt: string; lastUsedAt: string | null }[] };

/** Uploads a PDF (the CV) as the raw request body; the API checks the signature and the 5 MB limit. */
export async function uploadPdf(file: File): Promise<{ id: string; filename: string; sha256: string; size: number }> {
  return uploadAsset(file, "application/pdf", file.name);
}

/** Uploads a file the API stores as an asset (a PDF CV or a WebP image); the API checks the bytes, not the name. */
export async function uploadAsset(body: Blob, contentType: "application/pdf" | "image/webp", name: string): Promise<{ id: string; filename: string; sha256: string; size: number }> {
  const token = csrfToken();
  let response: Response;
  try {
    response = await fetch("/api/admin/assets", {
      method: "POST", credentials: "same-origin", body, signal: AbortSignal.timeout(60_000),
      headers: { "content-type": contentType, "x-filename": encodeURIComponent(name), ...(token ? { "x-csrf-token": token } : {}) },
    });
  } catch {
    throw new ApiError(0, UNREACHABLE);
  }
  const data = await response.json().catch(() => undefined);
  if (response.status === 401) throw new SignedOut();
  if (response.status === 413) throw new ApiError(413, "The file is larger than 5 MB.");
  if (!response.ok) throw new ApiError(response.status, data?.detail ?? `upload failed (${response.status})`);
  return data;
}
