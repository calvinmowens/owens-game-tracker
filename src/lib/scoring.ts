

import { computeWinnerIds, type WinnerRule } from "../../convex/winners";
import { normalizeComponentScores } from "./componentScores";

export type { WinnerRule };

export type ScoreEntryInput = {
  playerId: string;
  componentScores: Record<string, number>;

  instantVictory?: string | null;
};

export type ComputedEntry = ScoreEntryInput & {
  total: number;
};

export function computeTotal(
  componentScores: Record<string, number>,
  components?: string[],
): number {
  if (components && components.length > 0) {
    return components.reduce(
      (sum, name) => sum + (Number(componentScores[name]) || 0),
      0,
    );
  }
  return Object.values(componentScores).reduce(
    (sum, value) => sum + (Number(value) || 0),
    0,
  );
}

export function withTotals(
  entries: ScoreEntryInput[],
  components?: string[],
): ComputedEntry[] {
  return entries.map((entry) => {
    const scores = components
      ? normalizeComponentScores(entry.componentScores, components)
      : entry.componentScores;
    return {
      ...entry,
      componentScores: scores,
      instantVictory: entry.instantVictory || null,
      total: computeTotal(scores, components),
    };
  });
}

export function computeWinners(
  entries: Array<{
    playerId: string;
    total: number;
    instantVictory?: string | null;
  }>,
  winnerRule: WinnerRule = "highest",
): string[] {
  return computeWinnerIds(entries, winnerRule);
}

export function finalizeScore(
  entries: ScoreEntryInput[],
  winnerRule: WinnerRule = "highest",
  components?: string[],
): { entries: ComputedEntry[]; winnerIds: string[] } {
  const withTotal = withTotals(entries, components);
  return {
    entries: withTotal,
    winnerIds: computeWinners(withTotal, winnerRule),
  };
}
