import { describe, expect, it } from "vitest";
import {
  filterScores,
  headToHead,
  rangeStart,
  statsForPlayer,
} from "./analytics";
import type { Score } from "../data/types";

const day = 24 * 60 * 60 * 1000;
const now = Date.UTC(2024, 5, 15);

function score(
  partial: Partial<Score> & Pick<Score, "_id" | "playedAt" | "gameId">,
): Score {
  return {
    entries: [
      { playerId: "a", componentScores: { x: 10 }, total: 10 },
      { playerId: "b", componentScores: { x: 8 }, total: 8 },
    ],
    winnerIds: ["a"],
    ...partial,
  };
}

describe("analytics filters", () => {
  const scores: Score[] = [
    score({ _id: "old", gameId: "duel", playedAt: now - 40 * day }),
    score({ _id: "recent-duel", gameId: "duel", playedAt: now - 3 * day }),
    score({ _id: "recent-catan", gameId: "catan", playedAt: now - 2 * day }),
    score({
      _id: "draft",
      gameId: "duel",
      playedAt: now - 1 * day,
      status: "in_progress",
    }),
  ];

  it("computes range start from an injected clock", () => {
    expect(rangeStart("all", now)).toBeNull();
    expect(rangeStart("7d", now)).toBe(now - 7 * day);
    expect(rangeStart("30d", now)).toBe(now - 30 * day);
  });

  it("filters by date range without including drafts", () => {
    const last7 = filterScores(scores, {
      range: "7d",
      gameIds: null,
      now,
    });
    expect(last7.map((s) => s._id)).toEqual(["recent-duel", "recent-catan"]);
  });

  it("filters by game id and can include drafts", () => {
    const duel = filterScores(scores, {
      range: "all",
      gameIds: ["duel"],
      includeDrafts: true,
    });
    expect(duel.map((s) => s._id)).toEqual(["old", "recent-duel", "draft"]);
  });

  it("aggregates wins/win-rate on the filtered set", () => {
    const last7 = filterScores(scores, {
      range: "7d",
      gameIds: null,
      now,
    });
    const stats = statsForPlayer(last7, "a");
    expect(stats.gamesPlayed).toBe(2);
    expect(stats.wins).toBe(2);
    expect(stats.winRate).toBe(1);
  });

  it("counts head-to-head on a game-filtered subset", () => {
    const duel = filterScores(scores, {
      range: "all",
      gameIds: ["duel"],
    });
    expect(headToHead(duel, "a", "b")).toEqual({
      played: 2,
      aWins: 2,
      bWins: 0,
      ties: 0,
    });
  });
});
