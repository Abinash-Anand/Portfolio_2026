// Declarative field specs for the dashboard's forms (lowLevelArchitecture.md §12.2). A spec says how to edit one key of
// a JSON value; the form engine (FormFields.tsx) renders it and the shared Zod schema validates the result.

type Base = { readonly key: string; readonly label: string; readonly hint?: string };
export type Spec =
  /** Plain strings. `optional`: an empty value removes the key (the site then renders nothing for it). */
  | (Base & { readonly kind: "text" | "textarea" | "url" | "email" | "date"; readonly optional?: boolean })
  /** YYYY-MM or YYYY. `now`: a checkbox that stores `null` ("I work here now"). */
  | (Base & { readonly kind: "month"; readonly now?: string })
  | (Base & { readonly kind: "toggle" })
  | (Base & { readonly kind: "select"; readonly options: readonly (readonly [string, string])[]; readonly optional?: boolean })
  /** A list of strings, one per line. `count`: exactly this many lines. */
  | (Base & { readonly kind: "lines"; readonly count?: number; readonly optional?: boolean })
  /** A list of strings typed comma-separated (technologies, interests). */
  | (Base & { readonly kind: "chips"; readonly optional?: boolean })
  /** Ids chosen from the site's projects or disciplines. */
  | (Base & { readonly kind: "refs"; readonly source: "projects" | "disciplines"; readonly optional?: boolean })
  /** A nested object. `optional`: an "Include" checkbox adds or removes it, starting from `empty()`. */
  | (Base & { readonly kind: "group"; readonly fields: readonly Spec[]; readonly optional?: () => Record<string, unknown>; /** Folded away by default (e.g. fields the site does not show). */ readonly collapsed?: boolean })
  /** A repeatable group. `fixed`: the number of items cannot change (they can still be edited). */
  | (Base & { readonly kind: "list"; readonly fields: readonly Spec[]; readonly empty: () => Record<string, unknown>; readonly title?: string; readonly fixed?: boolean })
  /** Where a technology was used: projects (by title) plus free-text places. */
  | (Base & { readonly kind: "usedIn" })
  /** One source link to an existing project or experience entry. */
  | (Base & { readonly kind: "resultSource" })
  /** Project highlights: text, with an optional evidence level and discipline (plain text when neither is set). */
  | (Base & { readonly kind: "highlights" })
  /** The CV link: none, a URL or file path, or an uploaded PDF. */
  | (Base & { readonly kind: "resume" })
  /** An image (uploaded, resized to WebP in the browser, or a path/URL) with alt text and its size. */
  | (Base & { readonly kind: "media"; readonly optional?: boolean; /** Video only, locked to the 2-min demo preset, with an optional captions URL (walkthrough). */ readonly walkthrough?: boolean })
  /** Every key of an object of strings (and nested objects of strings), labelled from its key. */
  | (Base & { readonly kind: "auto" })
  /** A number (metrics). */
  | (Base & { readonly kind: "number"; readonly optional?: boolean })
  /**
   * A value that comes in several shapes, told apart by one key (`discriminant`, e.g. a diagram's `kind`): pick the
   * shape, then fill its fields. `optional`: a "None" choice removes it. A `key` of "" edits the value itself (a list
   * item).
   */
  | (Base & { readonly kind: "variant"; readonly discriminant: string; readonly optional?: boolean; readonly variants: readonly { readonly value: string; readonly label: string; readonly fields: readonly Spec[]; readonly empty: () => Record<string, unknown> }[] })
  /** Rare, structured values: edited as JSON. */
  | (Base & { readonly kind: "json"; readonly optional?: boolean });

/** One dashboard screen = one site section. `root` edits the section value itself (an object, or a list). */
export type SectionForm = { readonly key: string; readonly title: string; readonly area: string; /** Where the section appears on the current site. */ readonly shownOn: string; readonly intro?: string; readonly root: Spec };

/** "backToTop" → "Back to top". */
export function humanize(key: string): string {
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
