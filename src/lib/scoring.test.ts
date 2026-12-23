import { describe, expect, it } from "vitest";
import { SEED_GAMES } from "../data/seedGames";
import {
  computeTotal,
  computeWinners,
  finalizeScore,
  withTotals,
} from "./scoring";

describe("computeTotal", () => {
  it("sums all component values", () => {
    expect(computeTotal({ a: 10, b: 20, c: 5 })).toBe(35);
  });

  it("treats missing component keys as 0 when components listed", () => {
    expect(computeTotal({ a: 10 }, ["a", "b", "c"])).toBe(10);
  });

  it("ignores NaN-ish values via Number coercion", () => {
    expect(computeTotal({ a: 3, b: Number.NaN })).toBe(3);
  });
});

describe("computeWinners", () => {
  it("picks highest total by default", () => {
    expect(
      computeWinners([
        { playerId: "calvin", total: 120 },
        { playerId: "jenna", total: 140 },
      ]),
    ).toEqual(["jenna"]);
  });

  it("lets instant victory override lower points", () => {
    expect(
      computeWinners([
        {
          playerId: "calvin",
          total: 40,
          instantVictory: "Military victory",
        },
        { playerId: "jenna", total: 140 },
      ]),
    ).toEqual(["calvin"]);
  });

  it("keeps recording totals when science victory wins", () => {
    const result = finalizeScore(
      [
        {
          playerId: "calvin",
          componentScores: { a: 10 },
          instantVictory: null,
        },
        {
          playerId: "jenna",
          componentScores: { a: 5 },
          instantVictory: "Science victory",
        },
      ],
      "highest",
      ["a"],
    );
    expect(result.winnerIds).toEqual(["jenna"]);
    expect(result.entries.find((e) => e.playerId === "jenna")?.total).toBe(5);
    expect(result.entries.find((e) => e.playerId === "calvin")?.total).toBe(10);
  });

  it("supports lowest-wins games", () => {
    expect(
      computeWinners(
        [
          { playerId: "calvin", total: 42 },
          { playerId: "jenna", total: 55 },
        ],
        "lowest",
      ),
    ).toEqual(["calvin"]);
  });

  it("returns every tied player", () => {
    expect(
      computeWinners([
        { playerId: "calvin", total: 100 },
        { playerId: "jenna", total: 100 },
      ]),
    ).toEqual(["calvin", "jenna"]);
  });

  it("returns empty for no entries", () => {
    expect(computeWinners([])).toEqual([]);
  });
});

describe("ordered tiebreakers", () => {
  const tiedHighest = [
    {
      playerId: "calvin",
      total: 100,
      componentScores: { blue: 8, coins: 4, wonders: 10 },
    },
    {
      playerId: "jenna",
      total: 100,
      componentScores: { blue: 12, coins: 4, wonders: 7 },
    },
  ];

  it("does not use tiebreakers when final totals are not tied", () => {
    expect(
      computeWinners(
        [
          {
            playerId: "calvin",
            total: 110,
            componentScores: { blue: 1 },
          },
          {
            playerId: "jenna",
            total: 100,
            componentScores: { blue: 20 },
          },
        ],
        "highest",
        ["blue"],
      ),
    ).toEqual(["calvin"]);
  });

  it("uses the first non-tied component in the chosen order", () => {
    const result = finalizeScore(
      [
        {
          playerId: "calvin",
          componentScores: { blue: 8, coins: 9, wonders: 10 },
        },
        {
          playerId: "jenna",
          componentScores: { blue: 8, coins: 4, wonders: 15 },
        },
      ],
      "highest",
      ["blue", "coins", "wonders"],
      ["blue", "coins", "wonders"],
    );
    expect(result.entries[0]?.total).toBe(27);
    expect(result.entries[1]?.total).toBe(27);
    expect(result.winnerIds).toEqual(["calvin"]);
    expect(result.decidingTiebreaker).toBe("coins");
  });

  it("skips a later component when an earlier one already decides", () => {
    expect(
      computeWinners(tiedHighest, "highest", ["blue", "wonders"]),
    ).toEqual(["jenna"]);
    const result = finalizeScore(
      [
        {
          playerId: "calvin",
          componentScores: { blue: 8, coins: 4, wonders: 10 },
        },
        {
          playerId: "jenna",
          componentScores: { blue: 12, coins: 4, wonders: 6 },
        },
      ],
      "highest",
      ["blue", "coins", "wonders"],
      ["blue", "wonders"],
    );
    expect(result.entries[0]?.total).toBe(22);
    expect(result.entries[1]?.total).toBe(22);
    expect(result.winnerIds).toEqual(["jenna"]);
    expect(result.decidingTiebreaker).toBe("blue");
  });

  it("applies the game winnerRule to each tiebreaker component", () => {
    const tiedLowest = [
      {
        playerId: "calvin",
        total: 40,
        componentScores: { leftover: 6, rounds: 20 },
      },
      {
        playerId: "jenna",
        total: 40,
        componentScores: { leftover: 2, rounds: 22 },
      },
    ];
    expect(
      computeWinners(tiedLowest, "lowest", ["leftover", "rounds"]),
    ).toEqual(["jenna"]);
    expect(
      computeWinners(tiedLowest, "highest", ["leftover", "rounds"]),
    ).toEqual(["calvin"]);
  });

  it("keeps the existing tie when every chosen tiebreaker also ties", () => {
    expect(
      computeWinners(
        [
          {
            playerId: "calvin",
            total: 50,
            componentScores: { a: 10, b: 40 },
          },
          {
            playerId: "jenna",
            total: 50,
            componentScores: { a: 10, b: 40 },
          },
        ],
        "highest",
        ["a", "b"],
      ),
    ).toEqual(["calvin", "jenna"]);
  });

  it("only tiebreaks players who share the winning total", () => {
    expect(
      computeWinners(
        [
          {
            playerId: "calvin",
            total: 80,
            componentScores: { blue: 1 },
          },
          {
            playerId: "jenna",
            total: 80,
            componentScores: { blue: 9 },
          },
          {
            playerId: "quinn",
            total: 70,
            componentScores: { blue: 30 },
          },
        ],
        "highest",
        ["blue"],
      ),
    ).toEqual(["jenna"]);
  });
});

describe("finalizeScore", () => {
  it("sums every seed game's components (names read from the catalog)", () => {
    for (const game of SEED_GAMES) {
      const calvinScores = Object.fromEntries(
        game.components.map((name, i) => [name, (i + 1) * 10]),
      );
      const jennaScores = Object.fromEntries(
        game.components.map((name, i) => [name, (i + 1) * 11]),
      );
      const calvinTotal = game.components.reduce(
        (sum, _, i) => sum + (i + 1) * 10,
        0,
      );
      const jennaTotal = game.components.reduce(
        (sum, _, i) => sum + (i + 1) * 11,
        0,
      );
      const result = finalizeScore(
        [
          { playerId: "calvin", componentScores: calvinScores },
          { playerId: "jenna", componentScores: jennaScores },
        ],
        game.winnerRule,
        game.components,
        game.tiebreakerComponents,
      );
      expect(result.entries[0]?.total, game.name).toBe(calvinTotal);
      expect(result.entries[1]?.total, game.name).toBe(jennaTotal);
      expect(result.winnerIds, game.name).toEqual(
        game.winnerRule === "lowest" ? ["calvin"] : ["jenna"],
      );
    }
  });

  it("works with withTotals helper", () => {
    const totals = withTotals([
      { playerId: "a", componentScores: { x: 1, y: 2 } },
    ]);
    expect(totals[0].total).toBe(3);
  });
});
