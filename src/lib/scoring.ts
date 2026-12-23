import {
  computeWinnerIds,
  resolveWinners,
  type WinnerRule,
} from "../../convex/winners";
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
    componentScores?: Record<string, number>;
  }>,
  winnerRule: WinnerRule = "highest",
  tiebreakerComponents?: string[],
): string[] {
  return computeWinnerIds(entries, winnerRule, tiebreakerComponents);
}

export function finalizeScore(
  entries: ScoreEntryInput[],
  winnerRule: WinnerRule = "highest",
  components?: string[],
  tiebreakerComponents?: string[],
): {
  entries: ComputedEntry[];
  winnerIds: string[];
  decidingTiebreaker: string | null;
} {
  const withTotal = withTotals(entries, components);
  const resolved = resolveWinners(
    withTotal,
    winnerRule,
    tiebreakerComponents,
  );
  return {
    entries: withTotal,
    winnerIds: resolved.winnerIds,
    decidingTiebreaker: resolved.decidingTiebreaker,
  };
}
