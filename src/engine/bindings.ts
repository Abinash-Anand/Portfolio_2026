// Resolves data paths and `{path}` templates against the render scope. Pure: shared by the renderer, the router,
// the action dispatcher and the build-time share pages.

export type Scope = {
  readonly content: unknown;
  readonly site?: unknown;
  readonly params?: Readonly<Record<string, unknown>>;
  readonly item?: unknown;
  readonly index?: number;
  readonly modal?: Readonly<Record<string, unknown>>;
  /** The rendered page: `{ path, page }` (`$route.path` is the page behind an open overlay). */
  readonly route?: { readonly path: string; readonly page: string };
};

const segmentPattern = /([^.[\]]+)(?:\[([^\]=]+)=([^\]]+)\])?/g;

function get(value: unknown, key: string): unknown {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value) && /^\d+$/.test(key)) return value[Number(key)];
  if (typeof value === "object" && Object.prototype.hasOwnProperty.call(value, key)) return (value as Record<string, unknown>)[key];
  return undefined;
}

/** Whether a value counts as present for `visibleWhen`: anything but undefined, null, false, "", [] and {}. */
export function isPresent(value: unknown): boolean {
  if (value === undefined || value === null || value === false || value === "") return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}

/** `a.b.c` read from `value`, or undefined. */
export function getPathValue(value: unknown, dotted: string): unknown {
  return dotted.split(".").reduce<unknown>((current, key) => get(current, key), value);
}
const getPath = getPathValue;

const roots: Record<string, (scope: Scope) => unknown> = {
  content: (scope) => scope.content,
  site: (scope) => scope.site,
  $params: (scope) => scope.params,
  $item: (scope) => scope.item,
  $index: (scope) => scope.index,
  $modal: (scope) => scope.modal,
  $route: (scope) => scope.route,
};

export function isDataPath(text: string): boolean {
  return /^(?:content|site|\$params|\$route|\$item|\$index|\$modal)(?:[.[]|$)/.test(text);
}

/** The value at `path`, or `undefined` when any step is missing. Filters pick the first matching collection item. */
export function resolvePath(path: string, scope: Scope): unknown {
  const segments = [...path.matchAll(segmentPattern)];
  const [first, ...rest] = segments;
  if (!first || !(first[1]! in roots)) throw new Error(`Unknown data root in ${path}`);
  let current = roots[first[1]!]!(scope);
  for (const [, key, filterKey, filterValue] of rest) {
    current = get(current, key!);
    if (filterKey !== undefined && filterValue !== undefined) {
      const wanted = isDataPath(filterValue) ? resolvePath(filterValue, scope) : filterValue;
      current = Array.isArray(current) && wanted !== undefined ? current.find((entry) => getPath(entry, filterKey) === wanted) : undefined;
    }
  }
  return current;
}

/** Replaces each `{path}` in `text` with the resolved value; a missing value becomes an empty string. */
export function fillTemplate(text: string, scope: Scope): string {
  return text.replace(/\{([^{}]+)\}/g, (_, path: string) => {
    const value = resolvePath(path.trim(), scope);
    return value === undefined || value === null ? "" : String(value);
  });
}

/** A literal action value: a bare data path keeps its type (`"$index"` → 0); templates interpolate; anything else is literal. */
export function resolveValue(value: string | number | boolean, scope: Scope): unknown {
  if (typeof value !== "string") return value;
  if (isDataPath(value)) return resolvePath(value, scope);
  return /\{[^{}]+\}/.test(value) ? fillTemplate(value, scope) : value;
}
