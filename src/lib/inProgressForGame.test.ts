import { describe, expect, it } from "vitest";
import type { Score } from "../data/types";
import { findLatestInProgressForGame } from "./inProgressForGame";

function score(
  partial: Partial<Score> & Pick<Score, "_id" | "gameId">,
): Score {
  return {
    playedAt: 1_700_000_000_000,
    entries: [],
    winnerIds: [],
    ...partial,
  };
}

describe("findLatestInProgressForGame", () => {
  const g1 = "game-hand-foot";
  const g2 = "game-catan";

  it("returns undefined when no in-progress draft exists for the game", () => {
    const scores = [
      score({ _id: "s1", gameId: g1, status: "completed" }),
      score({ _id: "s2", gameId: g2, status: "in_progress" }),
    ];
    expect(findLatestInProgressForGame(scores, g1)).toBeUndefined();
  });

  it("ignores completed plays and picks in_progress for the requested gameId", () => {
    const draft = score({
      _id: "draft",
      gameId: g1,
      status: "in_progress",
      startedAt: 100,
    });
    const scores = [
      score({ _id: "old", gameId: g1, status: "completed" }),
      draft,
      score({ _id: "other", gameId: g2, status: "in_progress" }),
    ];
    expect(findLatestInProgressForGame(scores, g1)).toBe(draft);
  });

  it("returns the draft with the latest startedAt when multiple in-progress", () => {
    const older = score({
      _id: "older",
      gameId: g1,
      status: "in_progress",
      startedAt: 100,
      playedAt: 50,
    });
    const newer = score({
      _id: "newer",
      gameId: g1,
      status: "in_progress",
      startedAt: 200,
      playedAt: 150,
    });
    expect(
      findLatestInProgressForGame([older, newer], g1)?._id,
    ).toBe("newer");
  });

  it("falls back to playedAt when startedAt is missing", () => {
    const a = score({
      _id: "a",
      gameId: g1,
      status: "in_progress",
      playedAt: 300,
    });
    const b = score({
      _id: "b",
      gameId: g1,
      status: "in_progress",
      playedAt: 400,
    });
    expect(findLatestInProgressForGame([a, b], g1)?._id).toBe("b");
  });
});
