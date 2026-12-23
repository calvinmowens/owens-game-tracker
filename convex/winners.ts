export type WinnerRule = "highest" | "lowest";

type WinnerEntry<Id extends string = string> = {
  playerId: Id;
  total: number;
  instantVictory?: string | null;
};

export function computeWinnerIds<Id extends string>(
  entries: WinnerEntry<Id>[],
  rule: WinnerRule,
): Id[] {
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
