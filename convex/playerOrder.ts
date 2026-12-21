/** Default household roster order (UI defaults, not alphabetical). */
export const DEFAULT_HOUSEHOLD_PLAYER_NAMES = ["Jenna", "Calvin"] as const;

function playerDisplayRank(name: string): number {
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