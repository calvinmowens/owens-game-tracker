import { describe, expect, it } from "vitest";
import {
  parseScoreRaw,
  sanitizeScoreText,
} from "../components/ScoreNumberInput";
import {
  filterScores,
  type DateRangeKey,
} from "./analytics";
import {
  formatAvgPlayTime,
  formatPlayerCount,
  isCompleted,
  isInProgress,
  type Score,
} from "../data/types";

describe("score text inputs", () => {
  it("sanitizes to digits with optional leading minus", () => {
    expect(sanitizeScoreText("12a3")).toBe("123");
    expect(sanitizeScoreText("-4-5")).toBe("-45");
    expect(sanitizeScoreText("abc")).toBe("");
    expect(sanitizeScoreText("-")).toBe("-");
    expect(sanitizeScoreText("-12", false)).toBe("12");
  });

  it("treats empty and lone minus as 0", () => {
    expect(parseScoreRaw("")).toBe(0);
    expect(parseScoreRaw("-")).toBe(0);
    expect(parseScoreRaw("-7")).toBe(-7);
    expect(parseScoreRaw("12")).toBe(12);
  });
});

describe("player count and play time formatting", () => {
  it("never shows 2-2", () => {
    expect(formatPlayerCount(2, 2)).toBe("2 players");
    expect(formatPlayerCount(1, 1)).toBe("1 player");
    expect(formatPlayerCount(2, 4)).toBe("2–4 players");
  });

  it("formats avg play time", () => {
    expect(formatAvgPlayTime(undefined)).toBe("");
    expect(formatAvgPlayTime(35)).toBe("~35m");
    expect(formatAvgPlayTime(60)).toBe("~1h");
    expect(formatAvgPlayTime(75)).toBe("~1h 15m");
    expect(formatAvgPlayTime(90)).toBe("~1h 30m");
  });
});

describe("in-progress status for analytics", () => {
  const base: Score = {
    _id: "s1",
    gameId: "g1",
    playedAt: Date.now(),
    entries: [{ playerId: "p1", componentScores: { a: 1 }, total: 1 }],
    winnerIds: ["p1"],
  };

  it("treats missing status as completed", () => {
    expect(isCompleted(base)).toBe(true);
    expect(isInProgress(base)).toBe(false);
  });

  it("excludes in_progress from filterScores", () => {
    const scores: Score[] = [
      base,
      { ...base, _id: "s2", status: "completed" },
      { ...base, _id: "s3", status: "in_progress" },
    ];
    const filtered = filterScores(scores, {
      range: "all" as DateRangeKey,
      gameIds: null,
    });
    expect(filtered.map((s) => s._id)).toEqual(["s1", "s2"]);
  });
});
