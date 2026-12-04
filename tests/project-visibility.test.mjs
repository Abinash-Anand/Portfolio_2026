import assert from "node:assert/strict";
import test from "node:test";
import { createLoader } from "./helpers/app.mjs";

const { hasProjectSummary } = createLoader()("src/blocks/ProjectList.tsx");

test("projects without a non-empty summary are not public", () => {
  assert.equal(hasProjectSummary({ metadata: { description: "A real project summary." } }), true);
  assert.equal(hasProjectSummary({ metadata: { description: "   " } }), false);
  assert.equal(hasProjectSummary({ metadata: {} }), false);
});
