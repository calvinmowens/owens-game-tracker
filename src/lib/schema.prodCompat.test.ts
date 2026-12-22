import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Production already has score rows with these optional fields (historical
 * import, drafts, legacy clients). Convex deploy validates every document
 * against `convex/schema.ts` — dropping a field that exists in prod blocks deploy.
 *
 * Lives under `src/` (not `convex/`) so `npx convex deploy` typecheck — which
 * uses `convex/tsconfig.json` without Node types — does not fail on node: imports.
 */
const schemaPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../convex/schema.ts",
);
const schemaSource = readFileSync(schemaPath, "utf8");

describe("convex/schema.ts production compatibility", () => {
  it("scores: optional importKey + by_importKey index (historical import)", () => {
    expect(schemaSource).toMatch(
      /importKey:\s*v\.optional\(v\.string\(\)\)/,
    );
    expect(schemaSource).toMatch(
      /\.index\("by_importKey",\s*\["importKey"\]\)/,
    );
  });

  it("scores: optional startedAt (draft sort; legacy rows omit it)", () => {
    expect(schemaSource).toMatch(/startedAt:\s*v\.optional\(v\.number\(\)\)/);
  });

  it("scores: optional status (legacy rows treated as completed)", () => {
    expect(schemaSource).toMatch(
      /status:\s*v\.optional\(\s*v\.union\(v\.literal\("in_progress"\),\s*v\.literal\("completed"\)\)/,
    );
  });

  it("score entries: optional instantVictory", () => {
    expect(schemaSource).toMatch(
      /instantVictory:\s*v\.optional\(v\.union\(v\.string\(\),\s*v\.null\(\)\)\)/,
    );
  });

  it("scorePresence table (presence heartbeats; separate from scores)", () => {
    expect(schemaSource).toMatch(/scorePresence:\s*defineTable\(/);
  });
});
