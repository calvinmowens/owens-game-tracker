import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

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

  it("games: optional ordered tiebreakerComponents", () => {
    expect(schemaSource).toMatch(
      /tiebreakerComponents:\s*v\.optional\(v\.array\(v\.string\(\)\)\)/,
    );
  });

  it("games: leftover optional tiebreakerComponent from the reverted field", () => {
    expect(schemaSource).toMatch(
      /tiebreakerComponent:\s*v\.optional\(v\.string\(\)\)/,
    );
  });
});
