import { describe, expect, it } from "vitest";
import type { Score } from "../data/types";
import {
  componentStatsForGame,
  formatScoreStat,
} from "./componentStats";

function score(
  partial: Partial<Score> &
    Pick<Score, "_id" | "playedAt"> & {
      a?: Record<string, number>;
      b?: Record<string, number>;
      aTotal?: number;
      bTotal?: number;
    },
): Score {
  const {
    a = { Blue: 10, Green: 5 },
    b = { Blue: 8, Green: 4 },
    aTotal,
    bTotal,
    ...rest
  } = partial;
  const calvinTotal =
    aTotal ?? Object.values(a).reduce((sum, n) => sum + n, 0);
  const jennaTotal =
    bTotal ?? Object.values(b).reduce((sum, n) => sum + n, 0);
  return {
    gameId: "duel",
    entries: [
      { playerId: "calvin", componentScores: a, total: calvinTotal },
      { playerId: "jenna", componentScores: b, total: jennaTotal },
    ],
    winnerIds: [],
    ...rest,
  };
}

const components = ["Blue", "Green", "Wonders"];

describe("componentStatsForGame", () => {
  it("averages and highs per component and for the game total", () => {
    const scores: Score[] = [
      score({
        _id: "1",
        playedAt: 1,
        a: { Blue: 10, Green: 4, Wonders: 6 },
        b: { Blue: 8, Green: 12, Wonders: 2 },
      }),
      score({
        _id: "2",
        playedAt: 2,
        a: { Blue: 20, Green: 6, Wonders: 4 },
        b: { Blue: 12, Green: 4, Wonders: 10 },
      }),
    ];

    const rows = componentStatsForGame(scores, components, "calvin", "jenna");
    expect(rows.map((r) => r.label)).toEqual([
      "Blue",
      "Green",
      "Wonders",
      "Game total",
    ]);

    const blue = rows[0]!;
    expect(blue.a).toEqual({ avg: 15, high: 20, gamesPlayed: 2 });
    expect(blue.b).toEqual({ avg: 10, high: 12, gamesPlayed: 2 });

    const total = rows[3]!;
    expect(total.isTotal).toBe(true);
    expect(total.a).toEqual({ avg: 25, high: 30, gamesPlayed: 2 });
    expect(total.b).toEqual({ avg: 24, high: 26, gamesPlayed: 2 });
  });

  it("treats a missing component as 0", () => {
    const scores: Score[] = [
      score({
        _id: "1",
        playedAt: 1,
        a: { Blue: 10 },
        aTotal: 10,
        b: { Blue: 8, Green: 2 },
        bTotal: 10,
      }),
    ];
    const rows = componentStatsForGame(scores, ["Blue", "Green"], "calvin", "jenna");
    expect(rows[1]?.a).toEqual({ avg: 0, high: 0, gamesPlayed: 1 });
    expect(rows[1]?.b).toEqual({ avg: 2, high: 2, gamesPlayed: 1 });
  });

  it("returns null avg/high when a player never appeared", () => {
    const scores: Score[] = [
      {
        _id: "solo",
        gameId: "duel",
        playedAt: 1,
        winnerIds: ["calvin"],
        entries: [
          {
            playerId: "calvin",
            componentScores: { Blue: 7 },
            total: 7,
          },
        ],
      },
    ];
    const rows = componentStatsForGame(scores, ["Blue"], "calvin", "jenna");
    expect(rows[0]?.a).toEqual({ avg: 7, high: 7, gamesPlayed: 1 });
    expect(rows[0]?.b).toEqual({ avg: null, high: null, gamesPlayed: 0 });
    expect(rows[1]?.label).toBe("Game total");
    expect(rows[1]?.b.gamesPlayed).toBe(0);
  });
});

describe("formatScoreStat", () => {
  it("keeps integers and uses one decimal otherwise", () => {
    expect(formatScoreStat(15)).toBe("15");
    expect(formatScoreStat(12.5)).toBe("12.5");
    expect(formatScoreStat(12.25)).toBe("12.3");
    expect(formatScoreStat(null)).toBe("—");
  });
});
