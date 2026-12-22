import type { Id } from "./_generated/dataModel";

export type WinnerRule = "highest" | "lowest";

type WinnerEntry = {
  playerId: Id<"players">;
  total: number;
  componentScores: Record<string, number>;
  instantVictory?: string | null;
};

function tiebreakerValue(
  entry: WinnerEntry,
  component: string,
): number {
  return Number(entry.componentScores[component]) || 0;
}

/**
 * Winners by total (highest/lowest), then optional per-game tiebreaker component.
 * Instant victories override points. Tie on both total and tiebreaker => all tied.
 */
export function computeWinnerIds(
  entries: WinnerEntry[],
  rule: WinnerRule,
  tiebreakerComponent?: string | null,
): Id<"players">[] {
  if (entries.length === 0) return [];

  const instant = entries.filter(
    (e) => typeof e.instantVictory === "string" && e.instantVictory.length > 0,
  );
  if (instant.length > 0) return instant.map((e) => e.playerId);

  const target =
    rule === "lowest"
      ? Math.min(...entries.map((e) => e.total))
      : Math.max(...entries.map((e) => e.total));

  const byTotal = entries.filter((e) => e.total === target);
  if (byTotal.length <= 1 || !tiebreakerComponent) {
    return byTotal.map((e) => e.playerId);
  }

  const tbTarget =
    rule === "lowest"
      ? Math.min(...byTotal.map((e) => tiebreakerValue(e, tiebreakerComponent)))
      : Math.max(...byTotal.map((e) => tiebreakerValue(e, tiebreakerComponent)));

  const byTiebreaker = byTotal.filter(
    (e) => tiebreakerValue(e, tiebreakerComponent) === tbTarget,
  );
  return byTiebreaker.map((e) => e.playerId);
}