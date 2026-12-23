import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { formatPeriod, dateKey, yearOf } from "../src/app/application/periods.ts";
import { parsePeriod, upgradePortfolioDocument, defaultMonths } from "../src/app/application/upgradeContent.ts";
import { validatePortfolioDocument } from "../src/app/application/portfolioContract.ts";
import { normalizePortfolio } from "../src/app/application/normalizePortfolio.ts";

// Content model v2, dates (lowLevelArchitecture.md §20.1): dates are stored, the text is derived, and the derived text
// is exactly what the authored text used to be.

const root = resolve(import.meta.dirname, "..");
const read = (path) => JSON.parse(readFileSync(resolve(root, path), "utf8"));
const labels = { present: "Now", months: defaultMonths };

test("every authored period round-trips: text → dates → the same text", () => {
  // The schemaVersion 2 periods of portfolio.json and the fixture, plus the other shapes the format allows.
  for (const period of ["Jun—Aug 2026", "Dec 2024—Apr 2025", "Oct 2023—Oct 2024", "2023—Now", "2021—2023", "2019—2021", "Oct 2023—Now", "2021—May 2023"]) {
    const { start, end } = parsePeriod(period, "Now");
    assert.equal(formatPeriod(start, end, labels), period, period);
  }
  assert.deepEqual(parsePeriod("Jun—Aug 2026", "Now"), { start: "2026-06", end: "2026-08" });
  assert.deepEqual(parsePeriod("2023—Now", "Now"), { start: "2023", end: null });
});

test("unreadable or impossible periods fail loudly instead of guessing", () => {
  for (const period of ["sometime", "Smarch 2020—2021", "2024—2020", "2020", "2020—2021—2022", "Jun—Aug"]) assert.throws(() => parsePeriod(period, "Now"), Error, period);
});

test("dates order and format by their precision; month names and 'Now' come from content", () => {
  assert.ok(dateKey("2024-12") > dateKey("2024-01") && dateKey("2024-01") === dateKey("2024") && dateKey("2025") > dateKey("2024-12"));
  assert.equal(yearOf("2027-09"), "2027");
  assert.equal(formatPeriod("2026-06", null, { present: "Heute", months: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"] }), "Jun 2026—Heute");
});

test("the repository content is schemaVersion 3, and the site shows newest first with derived text", () => {
  for (const path of ["portfolio.json", "fixtures/portfolio.fixture.json"]) {
    const document = validatePortfolioDocument(read(path), path);
    assert.equal(document.schemaVersion, 3);
    const shuffled = { ...document, experience: [...document.experience].reverse() };
    const view = normalizePortfolio(shuffled);
    assert.deepEqual(view.experience.map((entry) => entry.id), document.experience.map((entry) => entry.id), `${path}: newest first regardless of stored order`);
    for (const entry of view.experience) {
      assert.equal(entry.period, formatPeriod(entry.start, entry.end, document.labels));
      assert.equal(entry.tech, entry.technologies.join(" · "));
    }
    assert.equal(view.currentPosition?.id ?? null, document.experience.find((entry) => entry.end === null)?.id ?? null);
    for (const chapter of view.education) assert.equal(chapter.yearStart, chapter.start.slice(0, 4));
  }
});

test("the v2 → v3 upgrade reproduces the rendered text, and is a no-op on v3", () => {
  // The upgrade is checked with every project shown (a hidden project is left out of rendered text by design).
  const v3 = read("portfolio.json");
  for (const project of v3.projects) delete project.metadata.hidden;
  const v2 = { ...v3, schemaVersion: 2,
    experience: v3.experience.map(({ start, end, technologies, ...rest }) => ({ ...rest, period: formatPeriod(start, end, labels), tech: technologies.join(" · ") })),
    education: v3.education.map(({ start, end, endIsExpected, ...rest }) => ({ ...rest, yearStart: start, yearEnd: end })),
    labels: (({ present, months, evidence, ...rest }) => rest)(v3.labels),
    projects: v3.projects.map(({ metadata: { disciplines, ...metadata }, ...project }) => ({ ...project, metadata })),
    technologies: normalizePortfolio(v3).technologies.map((group) => ({ label: group.label, items: group.items.map(({ name, usedIn }) => ({ name, usedIn })) })) };
  delete v2.disciplines;
  const upgraded = upgradePortfolioDocument(v2, new Date("2026-12-03"));
  assert.deepEqual(upgraded, v3);
  assert.equal(upgradePortfolioDocument(v3), v3);
});

test("the schema refuses dates in the wrong form or out of order", () => {
  const document = read("portfolio.json");
  const broken = (change) => { const copy = structuredClone(document); change(copy); return () => validatePortfolioDocument(copy); };
  assert.throws(broken((d) => { d.experience[0].start = "June 2026"; }), /experience\[0\]\.start: must be a date as YYYY-MM or YYYY/);
  assert.throws(broken((d) => { d.experience[0].end = "2020-01"; }), /experience\[0\]\.end: must not end before it starts/);
  assert.throws(broken((d) => { d.education[1].end = "2001"; }), /education\[1\]\.end: must not end before it starts/);
  assert.throws(broken((d) => { d.labels.months = ["Jan"]; }), /labels\.months: must contain 12 month names/);
});
