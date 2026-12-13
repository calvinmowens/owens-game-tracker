import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  partitionByImportKey,
  validateHistoricalBatch,
  type HistoricalBatchFile,
} from "./historicalImport";
import { makeImportKey } from "./historicalParse";

const HISTORICAL_DIR = join(import.meta.dirname, "../../scripts/historical");

function loadBatches(): Array<{ file: string; batch: HistoricalBatchFile }> {
  return readdirSync(HISTORICAL_DIR)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((file) => ({
      file,
      batch: JSON.parse(
        readFileSync(join(HISTORICAL_DIR, file), "utf8"),
      ) as HistoricalBatchFile,
    }));
}

describe("importKey idempotency", () => {
  it("skips keys that already exist and inserts the rest", () => {
    const items = [
      { importKey: makeImportKey("hand-and-foot-1", 1), n: 1 },
      { importKey: makeImportKey("hand-and-foot-1", 2), n: 2 },
      { importKey: makeImportKey("hand-and-foot-1", 3), n: 3 },
    ];
    const { insert, skip } = partitionByImportKey(items, [
      "hand-and-foot-1:1",
      "hand-and-foot-1:3",
    ]);
    expect(skip.map((i) => i.n)).toEqual([1, 3]);
    expect(insert.map((i) => i.n)).toEqual([2]);
  });

  it("inserts everything on a first run", () => {
    const items = [{ importKey: "a:1" }, { importKey: "a:2" }];
    expect(partitionByImportKey(items, []).insert).toHaveLength(2);
    expect(partitionByImportKey(items, []).skip).toHaveLength(0);
  });
});

describe("historical JSON files under scripts/historical", () => {
  const batches = loadBatches();

  it("finds at least one batch file", () => {
    expect(batches.length).toBeGreaterThan(0);
  });

  it("has unique importKeys across all batches", () => {
    const seen = new Map<string, string>();
    for (const { file, batch } of batches) {
      for (const game of batch.games ?? []) {
        expect(game.importKey, `${file} missing importKey`).toBeTruthy();
        const prior = seen.get(game.importKey);
        expect(
          prior,
          `duplicate importKey ${game.importKey} in ${file} (also ${prior})`,
        ).toBeUndefined();
        seen.set(game.importKey, file);
      }
    }
  });

  it.each(loadBatches().map(({ file }) => [file]))(
    "%s: dates, players, unique keys, totals",
    (file) => {
      const batch = JSON.parse(
        readFileSync(join(HISTORICAL_DIR, file), "utf8"),
      ) as HistoricalBatchFile;
      expect(batch.gameName).toBeTruthy();
      expect(batch.players.length).toBeGreaterThan(0);
      expect(batch.games.length).toBeGreaterThan(0);
      expect(validateHistoricalBatch(batch)).toEqual([]);
    },
  );
});
