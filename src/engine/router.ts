import { getPathValue, resolvePath, type Scope } from "./bindings.ts";
import type { Route } from "../schema/site.ts";

// History-API router over `site.routes`. The URL decides which page renders and which entity a parameterised route
// addresses; parameters that resolve to nothing (or paths inside a route's `space` that match no route) fall back.
// Owns no rendering, scrolling or focus except the documented restore-on-close in `back()`.

export type RouteMatch = {
  readonly route: Route;
  readonly params: Readonly<Record<string, unknown>>;
};

export type Resolution = { readonly match: RouteMatch; readonly redirect?: string };

function trim(path: string): string {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

/** Path parameters of `pattern` in `path` (both relative to the base, starting with "/"), or null. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const want = trim(pattern).split("/");
  const have = trim(path).split("/");
  if (want.length !== have.length) return null;
  const params: Record<string, string> = {};
  for (let index = 0; index < want.length; index++) {
    const expected = want[index]!;
    const actual = have[index]!;
    if (expected.startsWith(":")) {
      if (actual === "") return null;
      try {
        params[expected.slice(1)] = decodeURIComponent(actual);
      } catch {
        return null;
      }
    } else if (expected !== actual) return null;
  }
  return params;
}

/** Builds a concrete path from a route pattern and parameter values. */
export function buildPath(pattern: string, values: Readonly<Record<string, string>>): string {
  return pattern.replace(/:([a-zA-Z0-9]+)/g, (_, name: string) => encodeURIComponent(values[name] ?? ""));
}

function defaultMatch(routes: readonly Route[]): RouteMatch {
  return { route: routes.find((route) => route.path === "/") ?? routes[0]!, params: {} };
}

/**
 * Which route renders `path`. Parameters are checked against their collection; the entity is exposed as
 * `$params.<as>`. Unknown paths render the root route without a redirect (as before the router existed).
 */
export function resolveRoute(routes: readonly Route[], path: string, scope: Scope): Resolution {
  for (const route of routes) {
    const raw = matchPath(route.path, path);
    if (!raw) continue;
    const params: Record<string, unknown> = { ...raw };
    for (const [name, spec] of Object.entries(route.params ?? {})) {
      const collection = resolvePath(spec.in, scope);
      const entity = Array.isArray(collection) ? collection.find((entry) => getPathValue(entry, spec.key) === raw[name]) : undefined;
      if (entity === undefined) return { match: defaultMatch(routes), redirect: route.fallback ?? "/" };
      if (spec.as) params[spec.as] = entity;
    }
    return { match: { route, params } };
  }
  const space = routes.find((route) => route.space && (trim(path) === route.space || path.startsWith(`${route.space}/`)));
  if (space) return { match: defaultMatch(routes), redirect: space.fallback ?? "/" };
  return { match: defaultMatch(routes) };
}

type State = { readonly path: string; readonly match: RouteMatch };
type HistoryState = { readonly overlay?: boolean } | null;

export class Router {
  private state: State;
  private listeners = new Set<() => void>();
  private pendingBack = false;
  private readonly routes: readonly Route[];
  private readonly base: string;
  private readonly scope: () => Scope;

  constructor(routes: readonly Route[], base: string, scope: () => Scope) {
    this.routes = routes;
    this.base = base;
    this.scope = scope;
    const path = typeof location === "undefined" ? "/" : this.relative(location.pathname);
    this.state = this.settle(path, "replace");
  }

  /** Base-relative path ("/projects/x") → document href ("<base>projects/x"). */
  href(path: string): string {
    return `${this.base}${path.replace(/^\//, "")}`;
  }

  current(): State {
    return this.state;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    if (this.listeners.size === 1 && typeof window !== "undefined") window.addEventListener("popstate", this.onPop);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && typeof window !== "undefined") window.removeEventListener("popstate", this.onPop);
    };
  }

  /** Pushes `path`. `overlay` marks the entry as opened in-app, so `back()` can return to the page behind it. */
  navigate(path: string, options: { overlay?: boolean } = {}): void {
    history.pushState(options.overlay ? { overlay: true } : null, "", this.href(path));
    this.update(this.settle(path, "replace"));
  }

  /**
   * Leaves the current entry. After an in-app open this is the browser's Back, so Back, Close and Escape agree. On a
   * directly loaded URL there is nothing behind it: replace with `fallback`, then return the visitor to the link that
   * addresses the closed path (its container scrolled into view, the link focused after overlay focus restoration).
   */
  back(fallback: string): void {
    if (this.pendingBack) return;
    if ((history.state as HistoryState)?.overlay) {
      this.pendingBack = true;
      history.back();
      return;
    }
    const { route, params } = this.state.match;
    const raw = Object.fromEntries(Object.entries(params).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
    const closed = route.path === "/" ? this.state.path : buildPath(route.path, raw);
    history.replaceState(null, "", `${this.href(fallback)}${location.search}`);
    this.update(this.settle(fallback, "replace"));
    if (trim(closed) === trim(fallback)) return;
    const link = document.querySelector<HTMLElement>(`a[href="${CSS.escape(this.href(closed))}"]`);
    link?.parentElement?.scrollIntoView({ block: "start", behavior: "instant" });
    requestAnimationFrame(() => link?.focus({ preventScroll: true }));
  }

  private onPop = () => {
    this.pendingBack = false;
    this.update(this.settle(this.relative(location.pathname), "replace"));
  };

  private settle(path: string, mode: "replace"): State {
    const { match, redirect } = resolveRoute(this.routes, path, this.scope());
    if (redirect === undefined) return { path, match };
    if (mode === "replace" && typeof history !== "undefined") history.replaceState(null, "", `${this.href(redirect)}${location.search}`);
    return { path: redirect, match: resolveRoute(this.routes, redirect, this.scope()).match };
  }

  private update(next: State) {
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }

  private relative(pathname: string): string {
    return pathname.startsWith(this.base) ? `/${pathname.slice(this.base.length)}` : pathname;
  }
}
