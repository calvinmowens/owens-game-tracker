import { describe, expect, it } from "vitest";
import {
  totalGamesPlayed,
  winsBucketGranularity,
  winsOverTime,
  winsOverTimeChartData,
} from "./analytics";
import type { Score } from "../data/types";

function score(
  partial: Partial<Score> & Pick<Score, "_id" | "playedAt" | "winnerIds">,
): Score {
  return {
    gameId: "g1",
    entries: [
      { playerId: "a", componentScores: { x: 1 }, total: 1 },
      { playerId: "b", componentScores: { x: 0 }, total: 0 },
    ],
    ...partial,
  };
}

describe("wins over time", () => {
  it("uses day buckets for short ranges and month for all/1y", () => {
    expect(winsBucketGranularity("7d")).toBe("day");
    expect(winsBucketGranularity("30d")).toBe("day");
    expect(winsBucketGranularity("90d")).toBe("week");
    expect(winsBucketGranularity("all")).toBe("month");
  });

  it("counts sole wins only; ties are zero", () => {
    const day = Date.UTC(2024, 0, 10);
    const scores: Score[] = [
      score({
        _id: "1",
        playedAt: day,
        winnerIds: ["a"],
      }),
      score({
        _id: "2",
        playedAt: day + 1000,
        winnerIds: ["a", "b"], // tie
      }),
      score({
        _id: "3",
        playedAt: day + 2000,
        winnerIds: [],
      }),
      score({
        _id: "4",
        playedAt: Date.UTC(2024, 0, 11),
        winnerIds: ["b"],
      }),
    ];

    const rows = winsOverTime(scores, ["a", "b"], "day");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.wins).toEqual({ a: 1, b: 0 });
    expect(rows[1]?.wins).toEqual({ a: 0, b: 1 });

    const chart = winsOverTimeChartData(rows);
    expect(chart[0]).toMatchObject({ a: 1, b: 0 });
  });

  it("totalGamesPlayed is the filtered length", () => {
    expect(totalGamesPlayed([score({ _id: "1", playedAt: 1, winnerIds: ["a"] })])).toBe(
      1,
    );
    expect(totalGamesPlayed([])).toBe(0);
  });
});
