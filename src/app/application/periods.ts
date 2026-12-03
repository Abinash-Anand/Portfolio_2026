// Dates as data, text as a view: "2024-12" / "2024" in, "Dec 2024—Apr 2025" out. Pure and shared by the site, the
// build, the API and the migration, so every surface shows the same text.

export const monthOrYearPattern = /^(\d{4})(?:-(0[1-9]|1[0-2]))?$/;

export type PeriodLabels = { readonly present: string; readonly months: readonly string[] };

function parts(value: string): { year: string; month: number | null } {
  const match = monthOrYearPattern.exec(value);
  if (!match) throw new Error(`not a YYYY or YYYY-MM date: ${value}`);
  return { year: match[1]!, month: match[2] ? Number(match[2]) : null };
}

/** Sort key: later dates are larger; a year alone counts as its first month. */
export function dateKey(value: string): number {
  const { year, month } = parts(value);
  return Number(year) * 12 + (month ?? 1) - 1;
}

export function yearOf(value: string): string {
  return parts(value).year;
}

/**
 * "Jun—Aug 2026" (both months in one year), "Dec 2024—Apr 2025", "Oct 2023—Now", "2021—2023", "2023—Now".
 * The dash is an em dash, as in the original authored periods.
 */
export function formatPeriod(start: string, end: string | null, labels: PeriodLabels): string {
  const from = parts(start);
  const month = (value: { month: number | null }) => labels.months[value.month! - 1]!;
  const single = (value: { year: string; month: number | null }) => (value.month ? `${month(value)} ${value.year}` : value.year);
  if (end === null) return `${single(from)}—${labels.present}`;
  const to = parts(end);
  if (from.month && to.month && from.year === to.year) return `${month(from)}—${month(to)} ${to.year}`;
  return `${single(from)}—${single(to)}`;
}
