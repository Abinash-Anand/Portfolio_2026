import { dateKey } from "./periods.ts";

// One-time upgrade of a schemaVersion 2 portfolio document to schemaVersion 3 (lowLevelArchitecture.md §20.7):
// text periods become dates, technology lines become lists, education years become dates. Used by the migration
// script, the API's import endpoint and the API's database migration. Fails loudly on anything it cannot parse.

export const defaultMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const separator = /\s*[—–]\s*/;

function parseSide(text: string, months: readonly string[], fallbackYear?: string): string | null {
  const match = /^(?:([A-Za-z]{3,})\.?\s+)?(\d{4})$/.exec(text.trim()) ?? /^([A-Za-z]{3,})\.?$/.exec(text.trim());
  if (!match) return null;
  const [name, year] = match.length === 3 ? [match[1], match[2] ?? fallbackYear] : [match[1], fallbackYear];
  if (!year) return null;
  if (!name) return year;
  const index = months.findIndex((month) => month.toLowerCase() === name.slice(0, 3).toLowerCase());
  return index < 0 ? null : `${year}-${String(index + 1).padStart(2, "0")}`;
}

/** "Jun—Aug 2026" → {start: "2026-06", end: "2026-08"}; "2023—Now" → {start: "2023", end: null}. */
export function parsePeriod(period: string, present: string, months: readonly string[] = defaultMonths): { start: string; end: string | null } {
  const [left, right, ...rest] = period.split(separator);
  if (!left || !right || rest.length) throw new Error(`cannot read the period "${period}"`);
  const end = right.trim().toLowerCase() === present.toLowerCase() ? null : parseSide(right, months);
  if (end === undefined || (end === null && right.trim().toLowerCase() !== present.toLowerCase())) throw new Error(`cannot read the end of "${period}"`);
  const start = parseSide(left, months, end?.slice(0, 4));
  if (!start) throw new Error(`cannot read the start of "${period}"`);
  if (end !== null && dateKey(end) < dateKey(start)) throw new Error(`"${period}" ends before it starts`);
  return { start, end };
}

type Json = Record<string, any>;

/** Returns a new schemaVersion 3 document; a version 3 document is returned unchanged. */
export function upgradePortfolioDocument(input: unknown, today = new Date()): unknown {
  const document = input as Json;
  if (!document || typeof document !== "object" || document.schemaVersion !== 2) return input;
  const present = "Now";
  const months = defaultMonths;
  return {
    ...document,
    schemaVersion: 3,
    experience: upgradeExperience(document.experience, present, months),
    education: upgradeEducation(document.education, today),
    labels: { ...document.labels, present, months },
  };
}

export function upgradeExperience(entries: unknown, present = "Now", months: readonly string[] = defaultMonths): unknown {
  if (!Array.isArray(entries)) return entries;
  return entries.map((entry: Json) => {
    if (typeof entry?.period !== "string") return entry;
    const { period, tech, ...rest } = entry;
    return { ...rest, ...parsePeriod(period, present, months), technologies: typeof tech === "string" ? tech.split(/\s*·\s*/).filter(Boolean) : [] };
  });
}

export function upgradeEducation(chapters: unknown, today = new Date()): unknown {
  if (!Array.isArray(chapters)) return chapters;
  return chapters.map((chapter: Json) => {
    if (typeof chapter?.yearStart !== "string") return chapter;
    const { yearStart, yearEnd, ...rest } = chapter;
    return { ...rest, start: yearStart, end: yearEnd, endIsExpected: Number(yearEnd) > today.getFullYear() };
  });
}
