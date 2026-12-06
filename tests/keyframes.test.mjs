import assert from "node:assert/strict";
import test from "node:test";
import { parseKeyframes, sampleKeyframes } from "../src/engine/keyframes.ts";

// Scroll-layer keyframes (makeoverTaskList.md M1.4): N progress:value stops, and the three-value form unchanged.

const smoothstep = (value) => value * value * (3 - 2 * value);
const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-9, `${label ?? ""} ${actual} ≈ ${expected}`);
const lerp = (from, to, amount) => from + (to - from) * amount;
// The engine's sampler before M1.4, kept here as the reference for the three-value form.
function legacy(value, fallback) {
  const values = value?.split(",").map(Number).filter(Number.isFinite) ?? [];
  const frames = values.length === 1 ? [-values[0], 0, values[0]] : values.length === 2 ? [values[0], values[1], values[1]] : values.length >= 3 ? values.slice(0, 3) : [fallback, fallback, fallback];
  return (progress) => (progress <= 0.5 ? lerp(frames[0], frames[1], smoothstep(progress * 2)) : lerp(frames[1], frames[2], smoothstep((progress - 0.5) * 2)));
}

test("the three-value form samples exactly as before", () => {
  for (const [value, fallback] of [["28,0,-24", 0], ["0.3,1,0.4", 1], ["1.1,1.04,1.1", 1], ["12", 0], ["-1,0", 0], [undefined, 1], ["", 0], ["a,b", 0]]) {
    const frames = parseKeyframes(value, fallback);
    const reference = legacy(value, fallback);
    for (let step = 0; step <= 40; step++) {
      const progress = step / 40;
      assert.ok(Math.abs(sampleKeyframes(frames, progress) - reference(progress)) < 1e-12, `${value} at ${progress}`);
    }
    assert.equal(frames.rest, reference(0.5));
  }
});

test("N stops hold at their values, ease between them and hold flat outside them", () => {
  const frames = parseKeyframes("0:40, .2:0, .6:0, 1:-60", 0);
  assert.deepEqual(frames.stops, [[0, 40], [0.2, 0], [0.6, 0], [1, -60]]);
  near(sampleKeyframes(frames, 0), 40);
  near(sampleKeyframes(frames, 0.1), 20);
  near(sampleKeyframes(frames, 0.2), 0);
  near(sampleKeyframes(frames, 0.4), 0);
  near(sampleKeyframes(frames, 0.8), -30);
  near(sampleKeyframes(frames, 1), -60);
  assert.equal(frames.rest, 0);
  const inner = parseKeyframes(".6:1, .3:0", 0);
  assert.deepEqual(inner.stops, [[0.3, 0], [0.6, 1]], "stops are sorted");
  near(sampleKeyframes(inner, 0), 0);
  near(sampleKeyframes(inner, 1), 1);
  near(sampleKeyframes(inner, 0.45), 0.5);
});

test("bad stops are ignored and an empty list falls back", () => {
  assert.deepEqual(parseKeyframes("0:x, 1:5", 0).stops, [[1, 5]]);
  near(sampleKeyframes(parseKeyframes("x:1", 3), 0.5), 3);
  assert.deepEqual(parseKeyframes("-1:2, 2:4", 0).stops, [[0, 2], [1, 4]], "progress is clamped to 0–1");
});
