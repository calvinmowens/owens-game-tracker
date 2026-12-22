/**
 * Pure scoring helpers — no React/Convex imports so they stay easy to unit test.
 */

import { normalizeComponentScores } from "./componentScores";

export type WinnerRule = "highest" | "lowest";

export type ScoreEntryInput = {
  playerId: string;
  componentScores: Record<string, number>;
  /** Optional instant-win label (e.g. "Military victory") from game.instantVictories. */
  instantVictory?: string | null;
};

export type ComputedEntry = ScoreEntryInput & {
  total: number;
};

/** Sum every component value for one player's entry. Missing keys count as 0. */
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

function tiebreakerValue(
  entry: { componentScores: Record<string, number> },
  component: string,
): number {
  return Number(entry.componentScores[component]) || 0;
}

/**
 * Returns winner player ids. Instant victories override point totals.
 * When totals tie and `tiebreakerComponent` is set, same winnerRule applies to
 * that component (higher wins for highest games, lower for lowest). If the
 * tiebreaker also ties, every still-tied player wins (shared win / analytics tie).
 * Empty entries => no winners.
 */
export function computeWinners(
  entries: Array<{
    playerId: string;
    total: number;
    componentScores?: Record<string, number>;
    instantVictory?: string | null;
  }>,
  winnerRule: WinnerRule = "highest",
  tiebreakerComponent?: string | null,
): string[] {
  if (entries.length === 0) return [];

  const instant = entries.filter(
    (e) => typeof e.instantVictory === "string" && e.instantVictory.length > 0,
  );
  if (instant.length > 0) {
    // Prefer a single instant winner; if multiple slipped through, all of them win.
    return instant.map((e) => e.playerId);
  }

  const target =
    winnerRule === "lowest"
      ? Math.min(...entries.map((e) => e.total))
      : Math.max(...entries.map((e) => e.total));

  const byTotal = entries.filter((e) => e.total === target);
  if (byTotal.length <= 1 || !tiebreakerComponent) {
    return byTotal.map((e) => e.playerId);
  }

  const tbTarget =
    winnerRule === "lowest"
      ? Math.min(
          ...byTotal.map((e) =>
            tiebreakerValue(
              { componentScores: e.componentScores ?? {} },
              tiebreakerComponent,
            ),
          ),
        )
      : Math.max(
          ...byTotal.map((e) =>
            tiebreakerValue(
              { componentScores: e.componentScores ?? {} },
              tiebreakerComponent,
            ),
          ),
        );

  return byTotal
    .filter(
      (e) =>
        tiebreakerValue(
          { componentScores: e.componentScores ?? {} },
          tiebreakerComponent,
        ) === tbTarget,
    )
    .map((e) => e.playerId);
}

export function finalizeScore(
  entries: ScoreEntryInput[],
  winnerRule: WinnerRule = "highest",
  components?: string[],
  tiebreakerComponent?: string | null,
): { entries: ComputedEntry[]; winnerIds: string[] } {
  const withTotal = withTotals(entries, components);
  return {
    entries: withTotal,
    winnerIds: computeWinners(withTotal, winnerRule, tiebreakerComponent),
  };
}
