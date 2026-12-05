const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** `stored` with every key it lacks taken from `defaults`, recursively; stored values always win. Shared by the API
 * (composing a customised theme) and the build (a published snapshot older than the current tokens). */
export function withDefaults<T>(defaults: T, stored: unknown): T {
  if (!isRecord(defaults) || !isRecord(stored)) return stored as T;
  const merged: Record<string, unknown> = { ...defaults };
  for (const [key, value] of Object.entries(stored)) merged[key] = key in defaults ? withDefaults(defaults[key as keyof T], value) : value;
  return merged as T;
}
