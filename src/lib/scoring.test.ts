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

  it("returns every tied player when no tiebreaker is set", () => {
    expect(
      computeWinners([
        { playerId: "calvin", total: 100 },
        { playerId: "jenna", total: 100 },
      ]),
    ).toEqual(["calvin", "jenna"]);
  });

  it("breaks total ties with the configured component (highest game)", () => {
    expect(
      computeWinners(
        [
          {
            playerId: "calvin",
            total: 100,
            componentScores: { blue: 30, green: 10 },
          },
          {
            playerId: "jenna",
            total: 100,
            componentScores: { blue: 40, green: 5 },
          },
        ],
        "highest",
        "blue",
      ),
    ).toEqual(["jenna"]);
  });

  it("uses lowest-wins direction on tiebreaker for lowest games", () => {
    expect(
      computeWinners(
        [
          {
            playerId: "calvin",
            total: 50,
            componentScores: { r11: 8, r10: 3 },
          },
          {
            playerId: "jenna",
            total: 50,
            componentScores: { r11: 4, r10: 9 },
          },
        ],
        "lowest",
        "r11",
      ),
    ).toEqual(["jenna"]);
  });

  it("keeps shared win when tiebreaker values also tie", () => {
    expect(
      computeWinners(
        [
          {
            playerId: "calvin",
            total: 100,
            componentScores: { blue: 20 },
          },
          {
            playerId: "jenna",
            total: 100,
            componentScores: { blue: 20 },
          },
        ],
        "highest",
        "blue",
      ),
    ).toEqual(["calvin", "jenna"]);
  });

  it("returns empty for no entries", () => {
    expect(computeWinners([])).toEqual([]);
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

  it("7 Wonders Duel: Blue cards breaks a tied civilian total", () => {
    const duel = SEED_GAMES.find((g) => g.name === "7 Wonders Duel");
    expect(duel?.tiebreakerComponent).toBe("Blue cards");

    const calvin = {
      "Blue cards": 36,
      "Green cards": 18,
      "Yellow cards": 12,
      "Purple cards": 8,
      "Progress tokens": 6,
      Wonders: 10,
      "Coins (VP)": 4,
      Military: 6,
    };
    const jenna = {
      "Blue cards": 28,
      "Green cards": 22,
      "Yellow cards": 14,
      "Purple cards": 10,
      "Progress tokens": 6,
      Wonders: 10,
      "Coins (VP)": 4,
      Military: 6,
    };
    expect(computeTotal(calvin, duel!.components)).toBe(100);
    expect(computeTotal(jenna, duel!.components)).toBe(100);

    const result = finalizeScore(
      [
        { playerId: "calvin", componentScores: calvin },
        { playerId: "jenna", componentScores: jenna },
      ],
      duel!.winnerRule,
      duel!.components,
      duel!.tiebreakerComponent,
    );
    expect(result.winnerIds).toEqual(["calvin"]);
  });
});
