// A highlight such as "200+ records processed" as a stat chip: the leading figure and the rest (B04, M2.3 / M3.3).
// A highlight without a leading figure is not a stat and stays a line.
export function statOf(highlight: string): { readonly value: string; readonly label: string } | null {
  const match = /^(\S*\d\S*)\s+(.+)$/.exec(highlight.trim());
  return match ? { value: match[1]!, label: match[2]! } : null;
}
