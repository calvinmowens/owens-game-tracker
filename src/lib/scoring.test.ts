import { describe, expect, it } from "vitest";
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

describe("finalizeScore", () => {
  it("fills totals and winners for Hand & Foot style rounds", () => {
    const components = [
      "Round 1 Books & bonus points",
      "Round 1 Card points",
      "Round 2 Books & bonus points",
      "Round 2 Card points",
      "Round 3 Books & bonus points",
      "Round 3 Card points",
      "Round 4 Books & bonus points",
      "Round 4 Card points",
    ];
    // Legacy single-round keys still total correctly via normalize.
    const result = finalizeScore(
      [
        {
          playerId: "calvin",
          componentScores: {
            "Round 1": 500,
            "Round 2": 600,
            "Round 3": 400,
            "Round 4": 700,
          },
        },
        {
          playerId: "jenna",
          componentScores: {
            "Round 1": 450,
            "Round 2": 650,
            "Round 3": 500,
            "Round 4": 800,
          },
        },
      ],
      "highest",
      components,
    );

    expect(result.entries[0].total).toBe(2200);
    expect(result.entries[1].total).toBe(2400);
    expect(result.winnerIds).toEqual(["jenna"]);
  });

  it("works with withTotals helper", () => {
    const totals = withTotals([
      { playerId: "a", componentScores: { x: 1, y: 2 } },
    ]);
    expect(totals[0].total).toBe(3);
  });
});
