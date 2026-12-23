export {
  comparePlayersByDisplayOrder,
  DEFAULT_HOUSEHOLD_PLAYER_NAMES,
  sortPlayersByDisplayOrder,
} from "../../convex/playerOrder";

import { comparePlayersByDisplayOrder } from "../../convex/playerOrder";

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
