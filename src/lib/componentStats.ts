/**
 * Average and high score per scoring component (and game total) for two players.
 * Callers pass already-filtered completed scores for a single game.
 */

import type { Score, ScoreEntry } from "../data/types";

export type PlayerComponentStats = {
  avg: number | null;
  high: number | null;
  gamesPlayed: number;
};

export type ComponentStatRow = {
  key: string;
  label: string;
  isTotal: boolean;
  a: PlayerComponentStats;
  b: PlayerComponentStats;
};

function statsForPlayer(
  scores: Score[],
  playerId: string,
  pick: (entry: ScoreEntry) => number,
): PlayerComponentStats {
  const values: number[] = [];
  for (const score of scores) {
    const entry = score.entries.find((e) => e.playerId === playerId);
    if (!entry) continue;
    values.push(pick(entry));
  }
  if (values.length === 0) {
    return { avg: null, high: null, gamesPlayed: 0 };
  }
  const sum = values.reduce((total, value) => total + value, 0);
  return {
    avg: sum / values.length,
    high: Math.max(...values),
    gamesPlayed: values.length,
  };
}

/**
 * One row per scoring component, plus a game-total row.
 * Missing component keys count as 0, matching `computeTotal`.
 */
export function componentStatsForGame(
  scores: Score[],
  components: string[],
  aId: string,
  bId: string,
): ComponentStatRow[] {
  const rows: ComponentStatRow[] = components.map((name) => ({
    key: name,
    label: name,
    isTotal: false,
    a: statsForPlayer(
      scores,
      aId,
      (entry) => Number(entry.componentScores[name]) || 0,
    ),
    b: statsForPlayer(
      scores,
      bId,
      (entry) => Number(entry.componentScores[name]) || 0,
    ),
  }));

  rows.push({
    key: "__total__",
    label: "Game total",
    isTotal: true,
    a: statsForPlayer(scores, aId, (entry) => entry.total),
    b: statsForPlayer(scores, bId, (entry) => entry.total),
  });

  return rows;
}

/** Compact number for tables: integers stay integers, else one decimal. */
export function formatScoreStat(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
