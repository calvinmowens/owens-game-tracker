import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const gamesSource = readFileSync(join(root, "convex/games.ts"), "utf8");
const schemaSource = readFileSync(join(root, "convex/schema.ts"), "utf8");
const providerSource = readFileSync(
  join(root, "src/data/ConvexDataProvider.tsx"),
  "utf8",
);

describe("Convex game icon upload contract", () => {
  it("exposes games.generateUploadUrl and games.setImageFromStorage", () => {
    expect(gamesSource).toMatch(
      /export const generateUploadUrl = mutation\(/,
    );
    expect(gamesSource).toMatch(
      /export const setImageFromStorage = mutation\(/,
    );
    expect(gamesSource).toMatch(/ctx\.storage\.generateUploadUrl\(\)/);
  });

  it("stores uploaded game icons in Convex file storage", () => {
    expect(schemaSource).toMatch(
      /imageStorageId:\s*v\.optional\(v\.id\("_storage"\)\)/,
    );
  });

  it("uploads game icons through the games storage mutations", () => {
    expect(providerSource).toMatch(/api\.games\.generateUploadUrl/);
    expect(providerSource).toMatch(/api\.games\.setImageFromStorage/);
    expect(providerSource).toMatch(/uploadGameIcon:\s*async/);
  });
});
