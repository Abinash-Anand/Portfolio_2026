import assert from "node:assert/strict";
import test from "node:test";
import { countEase, formatCountable, parseCountable } from "../src/engine/countable.ts";

// Count-up numbers (makeoverTaskList.md M1.7): only the number moves; prefix, suffix, decimals and grouping stay.

test("parses one number with its prefix and suffix", () => {
  assert.deepEqual(parseCountable("230+"), { prefix: "", value: 230, decimals: 0, grouping: false, suffix: "+" });
  assert.deepEqual(parseCountable("€1.2M"), { prefix: "€", value: 1.2, decimals: 1, grouping: false, suffix: "M" });
  assert.deepEqual(parseCountable("99.9 %"), { prefix: "", value: 99.9, decimals: 1, grouping: false, suffix: " %" });
  assert.deepEqual(parseCountable("12,000 users"), { prefix: "", value: 12000, decimals: 0, grouping: true, suffix: " users" });
  assert.deepEqual(parseCountable("  40% "), { prefix: "", value: 40, decimals: 0, grouping: false, suffix: "%" });
});

test("text without exactly one number is not countable", () => {
  for (const text of ["v1.0.0", "2020–24", "Present", "", "1.2.3", "3 of 4"]) assert.equal(parseCountable(text), null, text);
});

test("formats every step in the shape of the final text and ends on it exactly", () => {
  for (const text of ["230+", "€1.2M", "99.9 %", "12,000 users", "0", "7"]) {
    const countable = parseCountable(text);
    assert.equal(formatCountable(countable, 1), text.trim(), text);
    assert.equal(formatCountable(countable, 1.5), text.trim(), `${text} clamps`);
  }
  assert.equal(formatCountable(parseCountable("12,000 users"), 0.5), "6,000 users");
  assert.equal(formatCountable(parseCountable("€1.2M"), 0), "€0.0M");
  assert.equal(countEase(0), 0);
  assert.equal(countEase(1), 1);
  assert.ok(countEase(0.5) > 0.5, "eases out");
});
