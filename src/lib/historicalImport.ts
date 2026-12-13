/**
 * Historical JSON + importKey rules — no Convex, no network.
 */

import { computeTotal } from "./scoring";

export type HistoricalEntry = {
  playerName: string;
  componentScores: Record<string, number>;
  instantVictory?: string | null;
};

export type HistoricalGame = {
  importKey: string;
  playedAt: number | null;
  dateStart?: string | null;
  dateEnd?: string | null;
  roundDates?: string[];
  dateProvisional?: boolean;
  notes?: string;
  entries: HistoricalEntry[];
};

export type HistoricalBatchFile = {
  gameName: string;
  importBatch?: string;
  players: string[];
  games: HistoricalGame[];
};

/** Skip rows whose importKey already exists (reruns must not duplicate). */
export function partitionByImportKey<T extends { importKey: string }>(
  items: T[],
  existingKeys: Iterable<string>,
): { insert: T[]; skip: T[] } {
  const existing = new Set(existingKeys);
  const insert: T[] = [];
  const skip: T[] = [];
  for (const item of items) {
    if (existing.has(item.importKey)) skip.push(item);
    else insert.push(item);
  }
  return { insert, skip };
}

export type HistoricalIssue = {
  importKey: string;
  message: string;
};

function hasDates(game: HistoricalGame): boolean {
  if (typeof game.playedAt === "number" && Number.isFinite(game.playedAt)) {
    return true;
  }
  if (typeof game.dateStart === "string" && game.dateStart.trim().length > 0) {
    return true;
  }
  return Array.isArray(game.roundDates) && game.roundDates.length > 0;
}

function scoresAreNumeric(scores: Record<string, number>): boolean {
  return Object.values(scores).every((v) => typeof v === "number" && Number.isFinite(v));
}

/**
 * Structural checks for a parsed historical batch.
 * Does not assume specific scoring-line names — totals are a sum of whatever
 * keys are present.
 */
export function validateHistoricalBatch(
  batch: HistoricalBatchFile,
): HistoricalIssue[] {
  const issues: HistoricalIssue[] = [];
  const seen = new Set<string>();
  const playerNames = batch.players ?? [];

  for (const game of batch.games ?? []) {
    const key = game.importKey || "(missing key)";
    if (!game.importKey || game.importKey.trim().length === 0) {
      issues.push({ importKey: key, message: "missing importKey" });
    } else if (seen.has(game.importKey)) {
      issues.push({ importKey: key, message: "duplicate importKey" });
    } else {
      seen.add(game.importKey);
    }

    if (!hasDates(game)) {
      issues.push({ importKey: key, message: "missing dates" });
    }

    const present = new Set(
      (game.entries ?? []).map((e) => e.playerName),
    );
    for (const name of playerNames) {
      if (!present.has(name)) {
        issues.push({
          importKey: key,
          message: `missing scores for ${name}`,
        });
      }
    }

    for (const entry of game.entries ?? []) {
      const scores = entry.componentScores ?? {};
      if (!scoresAreNumeric(scores)) {
        issues.push({
          importKey: key,
          message: `non-numeric scores for ${entry.playerName}`,
        });
        continue;
      }
      const summed = Object.values(scores).reduce((a, b) => a + b, 0);
      const computed = computeTotal(scores);
      if (computed !== summed) {
        issues.push({
          importKey: key,
          message: `total mismatch for ${entry.playerName}: computed ${computed} vs sum ${summed}`,
        });
      }
    }
  }

  return issues;
}
