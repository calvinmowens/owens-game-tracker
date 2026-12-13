#!/usr/bin/env node
/**
 * Push a historical JSON batch into Convex via importHistorical:importBatch.
 *
 * Does NOT run seed:seedAll. Idempotent — existing importKeys are skipped.
 *
 * Usage:
 *   node scripts/historical/run-import.mjs scripts/historical/hand-and-foot.json
 *   node scripts/historical/run-import.mjs scripts/historical/hand-and-foot.json --prod
 *   node scripts/historical/run-import.mjs … --allow-provisional-dates
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const jsonPath = process.argv[2];
if (!jsonPath) {
  console.error(
    "Usage: node scripts/historical/run-import.mjs <file.json> [--prod] [--allow-provisional-dates]",
  );
  process.exit(1);
}

const prod = process.argv.includes("--prod");
const allowProvisional = process.argv.includes("--allow-provisional-dates");

const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
if (raw.pairingReconciles === false && !allowProvisional) {
  console.error(
    `Date/round pairing does not reconcile (${raw.datesCount} dates vs ${raw.expectedRoundDates} rounds, leftover ${raw.leftoverDateCount}). ` +
      `Confirm leftover dates in the verification doc, or pass --allow-provisional-dates to import anyway.`,
  );
  process.exit(2);
}
const provisional = (raw.games ?? []).filter((g) => g.dateProvisional);
if (provisional.length > 0 && !allowProvisional) {
  console.error(
    `${provisional.length} games have incomplete date segments. ` +
      `Confirm dates in the verification doc, then re-run the parser or pass ` +
      `--allow-provisional-dates to force.`,
  );
  process.exit(2);
}

const missingPlayedAt = (raw.games ?? []).filter(
  (g) => typeof g.playedAt !== "number",
);
if (missingPlayedAt.length > 0) {
  console.error(
    `${missingPlayedAt.length} games are missing playedAt — fix JSON before import.`,
  );
  process.exit(2);
}

const args = {
  gameName: raw.gameName,
  allowProvisionalDates: allowProvisional,
  games: raw.games.map((g) => ({
    importKey: g.importKey,
    playedAt: g.playedAt,
    notes: g.notes,
    entries: g.entries.map((e) => ({
      playerName: e.playerName,
      componentScores: e.componentScores,
      instantVictory: e.instantVictory ?? null,
    })),
  })),
};

const cmd = ["convex", "run", "importHistorical:importBatch", JSON.stringify(args)];
if (prod) cmd.push("--prod");

console.log(
  `Running importHistorical:importBatch (${args.games.length} games)${prod ? " --prod" : ""}…`,
);
const result = spawnSync("npx", cmd, { stdio: "inherit", shell: false });
process.exit(result.status ?? 1);
