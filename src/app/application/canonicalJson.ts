/** JSON with object keys sorted at every level (undefined properties dropped), so equal content hashes equally.
 * Shared by the dashboard API (publish hash) and the site build (hash verification). */
/** The publish hash: the document alone (older snapshots) or the document with its presentation documents. */
export function snapshotHash(document: unknown, presentation: unknown, sha256: (text: string) => string): string {
  return sha256(canonicalJson(presentation === undefined ? document : { document, presentation }));
}

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).filter((key) => record[key] !== undefined).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
