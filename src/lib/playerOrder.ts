/** Default household roster order (UI defaults, not alphabetical). */
export const DEFAULT_HOUSEHOLD_PLAYER_NAMES = ["Jenna", "Calvin"] as const;

export function playerDisplayRank(name: string): number {
  const idx = DEFAULT_HOUSEHOLD_PLAYER_NAMES.indexOf(
    name as (typeof DEFAULT_HOUSEHOLD_PLAYER_NAMES)[number],
  );
  return idx >= 0 ? idx : DEFAULT_HOUSEHOLD_PLAYER_NAMES.length;
}

export function comparePlayersByDisplayOrder(
  a: { name: string },
  b: { name: string },
): number {
  const ra = playerDisplayRank(a.name);
  const rb = playerDisplayRank(b.name);
  if (ra !== rb) return ra - rb;
  return a.name.localeCompare(b.name);
}

export function sortPlayersByDisplayOrder<T extends { name: string }>(
  players: T[],
): T[] {
  return [...players].sort(comparePlayersByDisplayOrder);
}

/** Sort arbitrary rows by linked player name (unknown names sort last). */
export function sortByPlayerDisplayOrder<T>(
  items: T[],
  playerName: (item: T) => string | undefined,
): T[] {
  return [...items].sort((a, b) => {
    const na = playerName(a);
    const nb = playerName(b);
    if (!na && !nb) return 0;
    if (!na) return 1;
    if (!nb) return -1;
    return comparePlayersByDisplayOrder({ name: na }, { name: nb });
  });
}