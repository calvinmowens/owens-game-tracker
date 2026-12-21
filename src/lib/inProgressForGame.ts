import { isInProgress, type Score } from "../data/types";

/** Sort key for drafts: most recently started first. */
function draftRecency(score: Score): number {
  return score.startedAt ?? score.playedAt;
}

/**
 * Returns the most recent in-progress draft for a catalog game, if any.
 * When several drafts share the same gameId, the one with the latest
 * `startedAt` (or `playedAt`) wins.
 */
export function findLatestInProgressForGame(
  scores: Score[],
  gameId: string,
): Score | undefined {
  let best: Score | undefined;
  let bestKey = -Infinity;
  for (const score of scores) {
    if (score.gameId !== gameId || !isInProgress(score)) continue;
    const key = draftRecency(score);
    if (key > bestKey) {
      best = score;
      bestKey = key;
    }
  }
  return best;
}