export type WinnerRule = "highest" | "lowest";

export type WinnerEntry<Id extends string = string> = {
  playerId: Id;
  total: number;
  instantVictory?: string | null;
  componentScores?: Record<string, number>;
};

export type WinnerResolution<Id extends string = string> = {
  winnerIds: Id[];
  decidingTiebreaker: string | null;
};

export function normalizeTiebreakerComponents(
  components: string[],
  selected: string[] | undefined,
): string[] {
  if (!selected || selected.length === 0) return [];
  const allowed = new Set(
    components.map((name) => name.trim()).filter(Boolean),
  );
  const seen = new Set<string>();
  const next: string[] = [];
  for (const raw of selected) {
    const name = raw.trim();
    if (!name || !allowed.has(name) || seen.has(name)) continue;
    seen.add(name);
    next.push(name);
  }
  return next;
}

function componentValue(
  entry: WinnerEntry,
  component: string,
): number {
  return Number(entry.componentScores?.[component]) || 0;
}

function leadersByRule<Id extends string>(
  entries: WinnerEntry<Id>[],
  rule: WinnerRule,
  valueOf: (entry: WinnerEntry<Id>) => number,
): WinnerEntry<Id>[] {
  const target =
    rule === "lowest"
      ? Math.min(...entries.map(valueOf))
      : Math.max(...entries.map(valueOf));
  return entries.filter((entry) => valueOf(entry) === target);
}

export function resolveWinners<Id extends string>(
  entries: WinnerEntry<Id>[],
  rule: WinnerRule,
  tiebreakerComponents?: string[],
): WinnerResolution<Id> {
  if (entries.length === 0) {
    return { winnerIds: [], decidingTiebreaker: null };
  }

  const instant = entries.filter(
    (e) => typeof e.instantVictory === "string" && e.instantVictory.length > 0,
  );
  if (instant.length > 0) {
    return {
      winnerIds: instant.map((e) => e.playerId),
      decidingTiebreaker: null,
    };
  }

  let remaining = leadersByRule(entries, rule, (entry) => entry.total);
  if (remaining.length <= 1) {
    return {
      winnerIds: remaining.map((e) => e.playerId),
      decidingTiebreaker: null,
    };
  }

  const ordered = (tiebreakerComponents ?? [])
    .map((name) => name.trim())
    .filter(Boolean);

  for (const component of ordered) {
    const next = leadersByRule(remaining, rule, (entry) =>
      componentValue(entry, component),
    );
    if (next.length < remaining.length) {
      remaining = next;
      if (remaining.length === 1) {
        return {
          winnerIds: remaining.map((e) => e.playerId),
          decidingTiebreaker: component,
        };
      }
    } else {
      remaining = next;
    }
  }

  return {
    winnerIds: remaining.map((e) => e.playerId),
    decidingTiebreaker: null,
  };
}

export function computeWinnerIds<Id extends string>(
  entries: WinnerEntry<Id>[],
  rule: WinnerRule,
  tiebreakerComponents?: string[],
): Id[] {
  return resolveWinners(entries, rule, tiebreakerComponents).winnerIds;
}
