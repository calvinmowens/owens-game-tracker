import { describe, expect, it } from "vitest";
import type { Game, Score } from "../data/types";
import {
  distributionsByGame,
  evenlySpacedPicks,
  formatZScorePhrase,
  mergeStandardizedTrends,
  nearestTrendRowAtX,
  pinZ,
  populationStdev,
  rollingAverage,
  standardizedTrendPoints,
  withTrendDisplay,
  zScore,
} from "./scoreStandardize";

function score(
  partial: Partial<Score> &
    Pick<Score, "_id" | "gameId" | "playedAt"> & {
      totals?: Record<string, number>;
    },
): Score {
  const { totals = { a: 10, b: 8 }, ...rest } = partial;
  return {
    entries: Object.entries(totals).map(([playerId, total]) => ({
      playerId,
      componentScores: { x: total },
      total,
    })),
    winnerIds: [],
    ...rest,
  };
}

const games: Game[] = [
  {
    _id: "catan",
    name: "Catan",
    components: [
      "Cities",
      "Settlements",
      "Development cards",
      "Longest road",
      "Largest army",
    ],
    minPlayers: 3,
    maxPlayers: 4,
    winnerRule: "highest",
  },
  {
    _id: "hand",
    name: "Hand & Foot",
    components: ["Round 1"],
    minPlayers: 2,
    maxPlayers: 6,
    winnerRule: "highest",
  },
];

describe("populationStdev / zScore", () => {
  it("returns 0 for fewer than 2 values", () => {
    expect(populationStdev([])).toBe(0);
    expect(populationStdev([12])).toBe(0);
  });

  it("returns 0 when every value is the same", () => {
    expect(populationStdev([50, 50, 50])).toBe(0);
    expect(zScore(50, 50, 0)).toBe(0);
  });

  it("uses population SD (divide by n) so [0, 2] has SD 1", () => {
    expect(populationStdev([0, 2])).toBe(1);
    expect(zScore(2, 1, 1)).toBe(1);
    expect(zScore(0, 1, 1)).toBe(-1);
  });
});

describe("distributionsByGame", () => {
  it("computes mean/SD over all players' totals per game", () => {
    const scores: Score[] = [
      score({
        _id: "1",
        gameId: "catan",
        playedAt: 1,
        totals: { a: 0, b: 2 },
      }),
      score({
        _id: "2",
        gameId: "catan",
        playedAt: 2,
        totals: { a: 2, b: 4 },
      }),
    ];
    const dist = distributionsByGame(scores).get("catan");
    expect(dist?.playCount).toBe(2);
    expect(dist?.n).toBe(4);
    expect(dist?.mean).toBe(2);
    expect(dist?.stdev).toBe(Math.sqrt(2));
  });

  it("forces SD 0 when a game has fewer than 2 plays", () => {
    const scores: Score[] = [
      score({
        _id: "1",
        gameId: "catan",
        playedAt: 1,
        totals: { a: 8, b: 12 },
      }),
    ];
    const dist = distributionsByGame(scores).get("catan");
    expect(dist?.playCount).toBe(1);
    expect(dist?.n).toBe(2);
    expect(dist?.mean).toBe(10);
    expect(dist?.stdev).toBe(0);
  });

  it("keeps each game's distribution independent", () => {
    const scores: Score[] = [
      score({
        _id: "c1",
        gameId: "catan",
        playedAt: 1,
        totals: { a: 0, b: 2 },
      }),
      score({
        _id: "c2",
        gameId: "catan",
        playedAt: 2,
        totals: { a: 2, b: 4 },
      }),
      score({
        _id: "h1",
        gameId: "hand",
        playedAt: 3,
        totals: { a: 1000, b: 2000 },
      }),
    ];
    const byGame = distributionsByGame(scores);
    expect(byGame.get("catan")?.stdev).toBe(Math.sqrt(2));
    expect(byGame.get("hand")?.stdev).toBe(0);
    expect(byGame.get("hand")?.mean).toBe(1500);
  });
});

describe("standardizedTrendPoints", () => {
  it("z-scores a player's totals against that game's distribution", () => {
    const scores: Score[] = [
      score({
        _id: "1",
        gameId: "catan",
        playedAt: 10,
        totals: { a: 0, b: 2 },
      }),
      score({
        _id: "2",
        gameId: "catan",
        playedAt: 20,
        totals: { a: 2, b: 4 },
      }),
    ];
    const dist = distributionsByGame(scores);
    const points = standardizedTrendPoints(scores, "a", games, dist);
    expect(points).toHaveLength(2);
    expect(points[0]?.raw).toBe(0);
    expect(points[0]?.z).toBeCloseTo((0 - 2) / Math.sqrt(2));
    expect(points[1]?.raw).toBe(2);
    expect(points[1]?.z).toBeCloseTo(0);
    expect(points[0]?.gameName).toBe("Catan");
  });

  it("plots 0 when a game has only one play (even if players differ)", () => {
    const scores: Score[] = [
      score({
        _id: "1",
        gameId: "hand",
        playedAt: 1,
        totals: { a: 900, b: 1100 },
      }),
    ];
    const points = standardizedTrendPoints(
      scores,
      "a",
      games,
      distributionsByGame(scores),
    );
    expect(points[0]?.z).toBe(0);
    expect(points[0]?.raw).toBe(900);
  });
});

describe("mergeStandardizedTrends", () => {
  it("puts both players on the same timestamp and keeps raw + game", () => {
    const a = [
      {
        ts: 5,
        date: "Jan 5",
        gameId: "catan",
        gameName: "Catan",
        raw: 10,
        z: 1,
      },
    ];
    const b = [
      {
        ts: 5,
        date: "Jan 5",
        gameId: "catan",
        gameName: "Catan",
        raw: 8,
        z: -0.5,
      },
    ];
    expect(mergeStandardizedTrends(a, b)).toEqual([
      {
        date: "Jan 5",
        ts: 5,
        a: 1,
        aRaw: 10,
        aGame: "Catan",
        b: -0.5,
        bRaw: 8,
        bGame: "Catan",
      },
    ]);
  });
});

describe("formatZScorePhrase", () => {
  it("uses plain language with a signed SD", () => {
    expect(formatZScorePhrase(0)).toBe("typical (0 SD)");
    expect(formatZScorePhrase(0.001)).toBe("typical (0 SD)");
    expect(formatZScorePhrase(1.2)).toBe("1.20 SD above typical");
    expect(formatZScorePhrase(-0.5)).toBe("0.50 SD below typical");
  });
});

describe("rollingAverage", () => {
  it("uses an expanding then trailing window", () => {
    expect(rollingAverage([1, 3, 5, 7], 2)).toEqual([1, 2, 4, 6]);
  });

  it("skips holes so a missed game does not count as 0", () => {
    expect(rollingAverage([2, undefined, 6], 2)).toEqual([2, undefined, 4]);
  });

  it("returns undefined for empty / non-finite slots", () => {
    expect(rollingAverage([], 8)).toEqual([]);
    expect(rollingAverage([undefined, Number.NaN], 8)).toEqual([
      undefined,
      undefined,
    ]);
  });
});

describe("pinZ / withTrendDisplay", () => {
  it("pins values beyond ±3", () => {
    expect(pinZ(4)).toBe(3);
    expect(pinZ(-5)).toBe(-3);
    expect(pinZ(1.2)).toBe(1.2);
    expect(pinZ(undefined)).toBeUndefined();
  });

  it("adds rolling averages and pinned plot values on the merged rows", () => {
    const rows = [
      { date: "A", ts: 1, a: 1, b: 5 },
      { date: "B", ts: 2, a: 3, b: undefined },
      { date: "C", ts: 3, a: 5, b: 1 },
    ];
    const out = withTrendDisplay(rows, 2, 3);
    expect(out[0]?.aAvg).toBe(1);
    expect(out[1]?.aAvg).toBe(2);
    expect(out[2]?.aAvg).toBe(4);
    expect(out[1]?.bAvg).toBeUndefined();
    expect(out[2]?.bAvg).toBe(3);
    expect(out[2]?.i).toBe(2);
    expect(withTrendDisplay([{ date: "x", ts: 1, a: 9 }], 8, 3)[0]?.aPlot).toBe(
      3,
    );
  });
});

describe("evenlySpacedPicks", () => {
  it("keeps the ends and spaces the middle", () => {
    expect(evenlySpacedPicks([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 5)).toEqual([
      0, 2, 5, 7, 9,
    ]);
    expect(evenlySpacedPicks(["a", "b"], 5)).toEqual(["a", "b"]);
    expect(evenlySpacedPicks([], 4)).toEqual([]);
  });
});

describe("nearestTrendRowAtX", () => {
  const rows = withTrendDisplay([
    { date: "A", ts: 1, a: 1, b: 2 },
    { date: "B", ts: 2, a: 3 },
    { date: "C", ts: 3, b: 4 },
    { date: "D", ts: 4, a: 5, b: 6 },
  ]);

  it("returns undefined for empty data or bad x", () => {
    expect(nearestTrendRowAtX([], 0)).toBeUndefined();
    expect(nearestTrendRowAtX(rows, undefined)).toBeUndefined();
    expect(nearestTrendRowAtX(rows, null)).toBeUndefined();
    expect(nearestTrendRowAtX(rows, "")).toBeUndefined();
    expect(nearestTrendRowAtX(rows, "nope")).toBeUndefined();
    expect(nearestTrendRowAtX(rows, Number.NaN)).toBeUndefined();
  });

  it("picks the exact index and accepts numeric strings", () => {
    expect(nearestTrendRowAtX(rows, 2)?.date).toBe("C");
    expect(nearestTrendRowAtX(rows, "2")?.date).toBe("C");
    expect(nearestTrendRowAtX(rows, 0)?.ts).toBe(1);
  });

  it("rounds to the nearest game slot for fractional / out-of-range x", () => {
    expect(nearestTrendRowAtX(rows, 1.4)?.date).toBe("B");
    expect(nearestTrendRowAtX(rows, 1.6)?.date).toBe("C");
    expect(nearestTrendRowAtX(rows, -3)?.date).toBe("A");
    expect(nearestTrendRowAtX(rows, 99)?.date).toBe("D");
  });
});
