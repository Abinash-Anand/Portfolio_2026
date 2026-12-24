import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

// MCP clients (Claude Code) look for OAuth metadata under /.well-known/ before using the agent token. Vercel's page
// fallback answered those paths with the site's HTML (status 200), which the client failed to parse as JSON
// ("Unrecognized token '<'"). The API answers them with a JSON 404, so the client falls back to the bearer token.
test("/.well-known goes to the API, so MCP clients get JSON, never the site's HTML", () => {
  const config = JSON.parse(readFileSync(resolve(import.meta.dirname, "..", "vercel.json"), "utf8"));
  const api = config.rewrites.find((rule) => rule.source === "/api/:path*").destination.replace(/\/api\/:path\*$/, "");
  assert.ok(config.rewrites.some((rule) => rule.source === "/.well-known/:path*" && rule.destination === `${api}/.well-known/:path*`));
});
