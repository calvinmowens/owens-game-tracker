/**
 * Canonical scoring-component keys and aliases for stored scores.
 * Keep in sync with src/lib/componentScores.ts.
 */

export const HAND_FOOT_ROUNDS = [
  "Round 1",
  "Round 2",
  "Round 3",
  "Round 4",
] as const;

const BOOKS = "Books & bonus points";
const CARDS = "Card points";
const BOOKS_TITLE = "Books & Bonus Points";
const CARDS_TITLE = "Card Points";

export function handFootComponentNames(): string[] {
  return HAND_FOOT_ROUNDS.flatMap((round) => [
    `${round} ${BOOKS}`,
    `${round} ${CARDS}`,
  ]);
}

export function isHandFootSplitComponents(components: string[]): boolean {
  return (
    components.includes(`Round 1 ${BOOKS}`) &&
    components.includes(`Round 1 ${CARDS}`)
  );
}

function copyIfMissing(
  next: Record<string, number>,
  from: string,
  to: string,
) {
  if (
    !Object.prototype.hasOwnProperty.call(next, to) &&
    Object.prototype.hasOwnProperty.call(next, from) &&
    next[from] !== undefined
  ) {
    next[to] = next[from]!;
  }
}

export function normalizeComponentScores(
  componentScores: Record<string, number>,
  components: string[],
): Record<string, number> {
  const next: Record<string, number> = { ...componentScores };

  if (components.length === 1 && components[0] === "Final score") {
    if (
      !Object.prototype.hasOwnProperty.call(next, "Final score") ||
      next["Final score"] === undefined
    ) {
      const sum = Object.values(next).reduce(
        (a, b) => a + (Number(b) || 0),
        0,
      );
      if (Object.keys(next).length > 0) next["Final score"] = sum;
    }
    return next;
  }

  // Catan: legacy single Victory points → Cities (other lines stay 0).
  if (
    components.includes("Cities") &&
    components.includes("Settlements") &&
    components.includes("Development cards")
  ) {
    copyIfMissing(next, "Victory points", "Cities");
  }

  // Doomlings: legacy single Final score → Trait score (other lines stay 0).
  if (
    components.includes("Trait score") &&
    components.includes("Negative opponent effects")
  ) {
    copyIfMissing(next, "Final score", "Trait score");
  }

  // Desperate Oasis: legacy flat totals → Round 1 lines (newer rounds stay 0).
  if (
    components.includes("Round 1 oasis cards") &&
    components.includes("Round 1 palm tokens")
  ) {
    copyIfMissing(next, "Oasis cards", "Round 1 oasis cards");
    copyIfMissing(next, "Palm tokens", "Round 1 palm tokens");
  }

  if (!isHandFootSplitComponents(components)) return next;

  for (const round of HAND_FOOT_ROUNDS) {
    const booksKey = `${round} ${BOOKS}`;
    const cardKey = `${round} ${CARDS}`;
    copyIfMissing(next, `${round} ${BOOKS_TITLE}`, booksKey);
    copyIfMissing(next, `${round} ${CARDS_TITLE}`, cardKey);
    copyIfMissing(next, `${round} Points Card`, cardKey);
    if (
      next[booksKey] === undefined &&
      next[round] !== undefined
    ) {
      next[booksKey] = next[round]!;
    }
  }
  return next;
}

/** Persistable map: canonical keys only (used by one-shot remap). */
export function remapEntryComponentScores(
  componentScores: Record<string, number>,
  components: string[],
): Record<string, number> {
  const normalized = normalizeComponentScores(componentScores, components);
  const out: Record<string, number> = {};
  for (const name of components) {
    out[name] = Number(normalized[name]) || 0;
  }
  return out;
}
