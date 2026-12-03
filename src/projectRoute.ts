/**
 * Pure URL helpers for project case-study routes (`<base>projects/<slug>`).
 *
 * The URL only says which project the existing DetailOverlay shows; it owns no rendering, scrolling or focus.
 * `base` is Vite's BASE_URL, which always ends in "/".
 */

const segment = "projects/";

export function projectPath(base: string, slug: string): string {
  return `${base}${segment}${encodeURIComponent(slug)}`;
}

/** The slug a pathname addresses, or null when the pathname is not a single-segment project route under `base`. */
export function slugFromPath(base: string, pathname: string): string | null {
  const prefix = `${base}${segment}`;
  if (!pathname.startsWith(prefix)) return null;
  const rest = pathname.slice(prefix.length).replace(/\/+$/, "");
  if (rest === "" || rest.includes("/")) return null;
  try {
    return decodeURIComponent(rest);
  } catch {
    return null;
  }
}

/** True for any pathname under `<base>projects/`, including malformed ones, so they can fall back to the index. */
export function isProjectSpace(base: string, pathname: string): boolean {
  return pathname.startsWith(`${base}${segment}`) || pathname === `${base}${segment.slice(0, -1)}`;
}

/** Document titles, shared by the app and the build-time share pages so both always agree. */
export function indexTitle(person: { readonly name: string; readonly role: string }): string {
  return `${person.name} · ${person.role}`;
}

export function projectTitle(projectName: string, person: { readonly name: string }): string {
  return `${projectName} — ${person.name}`;
}
