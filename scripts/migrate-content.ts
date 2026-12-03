// One-time upgrade of portfolio.json-shaped files from schemaVersion 2 to 3 (dates instead of text periods).
// Usage: node --experimental-strip-types scripts/migrate-content.ts portfolio.json fixtures/portfolio.fixture.json
import { readFileSync, writeFileSync } from "node:fs";
import { upgradePortfolioDocument } from "../src/app/application/upgradeContent.ts";
import { validatePortfolioDocument } from "../src/app/application/portfolioContract.ts";

for (const path of process.argv.slice(2)) {
  const before = JSON.parse(readFileSync(path, "utf8"));
  const after = upgradePortfolioDocument(before);
  validatePortfolioDocument(after, path);
  writeFileSync(path, `${JSON.stringify(after, null, 2)}\n`);
  console.log(`${path}: schemaVersion ${before.schemaVersion} → 3`);
}
