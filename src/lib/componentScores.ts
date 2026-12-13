/**
 * Helpers for game component keys — especially Hand & Foot's move from a
 * single "Round N" line to Books & Bonus + Card Points per round.
 */

export const HAND_FOOT_ROUNDS = [
  "Round 1",
  "Round 2",
  "Round 3",
  "Round 4",
] as const;

export function handFootComponentNames(): string[] {
  return HAND_FOOT_ROUNDS.flatMap((round) => [
    `${round} Books & Bonus Points`,
    `${round} Card Points`,
  ]);
}

/** True when this looks like the new Hand & Foot component set. */
export function isHandFootSplitComponents(components: string[]): boolean {
  return (
    components.includes("Round 1 Books & Bonus Points") &&
    components.includes("Round 1 Card Points")
  );
}

/**
 * Map legacy `Round N` values into `Round N Books & Bonus Points` when the
 * new key is absent, so old scores still edit and total correctly.
 */
export function normalizeComponentScores(
  componentScores: Record<string, number>,
  components: string[],
): Record<string, number> {
  const next: Record<string, number> = { ...componentScores };
  if (!isHandFootSplitComponents(components)) return next;

  for (const round of HAND_FOOT_ROUNDS) {
    const booksKey = `${round} Books & Bonus Points`;
    const cardKey = `${round} Card Points`;
    const oldCardKey = `${round} Points Card`;
    const hasBooks = Object.prototype.hasOwnProperty.call(next, booksKey);
    const hasCard = Object.prototype.hasOwnProperty.call(next, cardKey);
    const legacy = next[round];
    if (legacy !== undefined && !hasBooks) {
      next[booksKey] = legacy;
    }
    // Rename prior "Points Card" key if present.
    if (
      !hasCard &&
      Object.prototype.hasOwnProperty.call(next, oldCardKey) &&
      next[oldCardKey] !== undefined
    ) {
      next[cardKey] = next[oldCardKey]!;
    }
  }
  return next;
}

export type ComponentGroup = {
  /** Optional section heading (e.g. "Round 1"). */
  heading?: string;
  /** Keys as stored on the score. */
  fields: Array<{ key: string; label: string }>;
};

/**
 * Group `Round N …` fields under a round heading; leave other games flat.
 */
export function groupScoreComponents(components: string[]): ComponentGroup[] {
  const byRound = new Map<string, Array<{ key: string; label: string }>>();
  const plain: Array<{ key: string; label: string }> = [];

  for (const key of components) {
    const match = /^(Round \d+)\s+(.+)$/.exec(key);
    if (match) {
      const heading = match[1]!;
      const label = match[2]!;
      const list = byRound.get(heading) ?? [];
      list.push({ key, label });
      byRound.set(heading, list);
    } else {
      plain.push({ key, label: key });
    }
  }

  if (byRound.size === 0) return [{ fields: plain }];

  const ordered: ComponentGroup[] = [];
  const seen = new Set<string>();
  for (const key of components) {
    const match = /^(Round \d+)\s+/.exec(key);
    if (!match) continue;
    const heading = match[1]!;
    if (seen.has(heading)) continue;
    seen.add(heading);
    ordered.push({ heading, fields: byRound.get(heading)! });
  }
  if (plain.length > 0) ordered.push({ fields: plain });
  return ordered;
}
