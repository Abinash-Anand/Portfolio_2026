// Numbers that count up or roll (makeoverTaskList.md M1.7). A displayed value such as "230+", "€1.2M", "99.9 %" or
// "12,000" is split into its text around one number, so only the number moves and the prefix and suffix stay put.
// A value with no number, or with more than one ("v1.0.0", "2020–24"), is not countable and is shown as written.

export type Countable = { readonly prefix: string; readonly value: number; readonly decimals: number; readonly grouping: boolean; readonly suffix: string };

const single = /^([^\d]*?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?([^\d]*)$/;

export function parseCountable(text: string): Countable | null {
  const match = single.exec(text.trim());
  if (!match) return null;
  const [, prefix = "", whole = "", fraction = "", suffix = ""] = match;
  if (/[\d.]$/.test(prefix) || /^[.\d]/.test(suffix)) return null;
  const value = Number(`${whole.replace(/,/g, "")}${fraction ? `.${fraction}` : ""}`);
  return Number.isFinite(value) ? { prefix, value, decimals: fraction.length, grouping: whole.includes(","), suffix } : null;
}

/** The text at `amount` (0–1) of the way from zero to the number, with the same decimals, grouping and affixes. */
export function formatCountable(countable: Countable, amount: number): string {
  const current = countable.value * Math.min(1, Math.max(0, amount));
  const fixed = current.toFixed(countable.decimals);
  const [whole, fraction] = fixed.split(".");
  const grouped = countable.grouping ? whole!.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : whole;
  return `${countable.prefix}${grouped}${fraction ? `.${fraction}` : ""}${countable.suffix}`;
}

/** Easing for the count: fast at first, settling on the final number (ease-out cubic). */
export const countEase = (progress: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, progress)), 3);
