import { describe, expect, it } from "vitest";
import { statsForPlayer, winStreaks } from "./analytics";
import type { Score } from "../data/types";

function score(
  partial: Partial<Score> &
    Pick<Score, "_id" | "playedAt" | "winnerIds"> & {
      players?: string[];
    },
): Score {
  const players = partial.players ?? ["a", "b"];
  return {
    gameId: "g1",
    entries: players.map((playerId, i) => ({
      playerId,
      componentScores: { x: i === 0 ? 1 : 0 },
      total: i === 0 ? 1 : 0,
    })),
    ...partial,
  };
}

describe("winStreaks", () => {
  it("computes current and best streaks; ties break the run", () => {
    const scores: Score[] = [
      score({ _id: "1", playedAt: 1, winnerIds: ["a"] }),
      score({ _id: "2", playedAt: 2, winnerIds: ["a"] }),
      score({ _id: "3", playedAt: 3, winnerIds: ["a", "b"] }), // tie
      score({ _id: "4", playedAt: 4, winnerIds: ["a"] }),
      score({ _id: "5", playedAt: 5, winnerIds: ["a"] }),
      score({ _id: "6", playedAt: 6, winnerIds: ["a"] }),
    ];
    expect(winStreaks(scores, "a")).toEqual({ current: 3, best: 3 });
    expect(winStreaks(scores, "b")).toEqual({ current: 0, best: 0 });
  });

  it("current streak is 0 when the latest game was not a sole win", () => {
    const scores: Score[] = [
      score({ _id: "1", playedAt: 1, winnerIds: ["a"] }),
      score({ _id: "2", playedAt: 2, winnerIds: ["a"] }),
      score({ _id: "3", playedAt: 3, winnerIds: ["b"] }),
    ];
    expect(winStreaks(scores, "a")).toEqual({ current: 0, best: 2 });
  });

  it("respects a game-filtered subset (dynamic with Analytics filters)", () => {
    const all: Score[] = [
      score({
        _id: "1",
        playedAt: 1,
        winnerIds: ["a"],
        gameId: "duel",
      }),
      score({
        _id: "2",
        playedAt: 2,
        winnerIds: ["b"],
        gameId: "catan",
      }),
      score({
        _id: "3",
        playedAt: 3,
        winnerIds: ["a"],
        gameId: "duel",
      }),
    ];
    const duelOnly = all.filter((s) => s.gameId === "duel");
    expect(winStreaks(duelOnly, "a")).toEqual({ current: 2, best: 2 });
    // Across all games the middle loss breaks the current streak.
    expect(winStreaks(all, "a")).toEqual({ current: 1, best: 1 });
  });

  it("statsForPlayer exposes cur/high streak fields", () => {
    const scores: Score[] = [
      score({ _id: "1", playedAt: 1, winnerIds: ["a"] }),
      score({ _id: "2", playedAt: 2, winnerIds: ["a"] }),
    ];
    const stats = statsForPlayer(scores, "a");
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(2);
    expect(stats.wins).toBe(2);
  });
});
