import type { Id } from "./_generated/dataModel";

export type WinnerRule = "highest" | "lowest";

type WinnerEntry = {
  playerId: Id<"players">;
  total: number;
  instantVictory?: string | null;
};

/** Winners by total (highest/lowest). Instant victories override points. Ties return all tied players. */
export function computeWinnerIds(
  entries: WinnerEntry[],
  rule: WinnerRule,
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

  return entries.filter((e) => e.total === target).map((e) => e.playerId);
}