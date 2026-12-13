import { describe, expect, it } from "vitest";
import {
  groupScoreComponents,
  handFootComponentNames,
  normalizeComponentScores,
} from "./componentScores";
import { finalizeScore } from "./scoring";

describe("Hand & Foot component split", () => {
  const components = handFootComponentNames();

  it("defines eight fields (two per round)", () => {
    expect(components).toHaveLength(8);
    expect(components[0]).toBe("Round 1 Books & bonus points");
    expect(components[1]).toBe("Round 1 Card points");
  });

  it("maps legacy Round N into Books & bonus points", () => {
    const normalized = normalizeComponentScores(
      { "Round 1": 520, "Round 2": 100 },
      components,
    );
    expect(normalized["Round 1 Books & bonus points"]).toBe(520);
    expect(normalized["Round 2 Books & bonus points"]).toBe(100);
    expect(normalized["Round 1 Card points"]).toBeUndefined();
  });

  it("does not overwrite an existing Books & bonus value", () => {
    const normalized = normalizeComponentScores(
      {
        "Round 1": 520,
        "Round 1 Books & bonus points": 400,
        "Round 1 Card points": 50,
      },
      components,
    );
    expect(normalized["Round 1 Books & bonus points"]).toBe(400);
  });

  it("renames Title Case and Points Card keys to sentence case", () => {
    const fromTitle = normalizeComponentScores(
      {
        "Round 1 Books & Bonus Points": 400,
        "Round 1 Card Points": 50,
      },
      components,
    );
    expect(fromTitle["Round 1 Books & bonus points"]).toBe(400);
    expect(fromTitle["Round 1 Card points"]).toBe(50);

    const fromPointsCard = normalizeComponentScores(
      { "Round 1 Points Card": 75 },
      components,
    );
    expect(fromPointsCard["Round 1 Card points"]).toBe(75);
  });

  it("totals books + points card (and legacy via normalize)", () => {
    const result = finalizeScore(
      [
        {
          playerId: "a",
          componentScores: {
            "Round 1 Books & bonus points": 300,
            "Round 1 Card points": 50,
            "Round 2 Books & bonus points": 100,
            "Round 2 Card points": -20,
          },
        },
        {
          playerId: "b",
          componentScores: {
            "Round 1": 200,
            "Round 2": 80,
          },
        },
      ],
      "highest",
      components,
    );
    expect(result.entries.find((e) => e.playerId === "a")?.total).toBe(430);
    expect(result.entries.find((e) => e.playerId === "b")?.total).toBe(280);
  });

  it("groups fields under Round headings", () => {
    const groups = groupScoreComponents(components);
    expect(groups).toHaveLength(4);
    expect(groups[0]?.heading).toBe("Round 1");
    expect(groups[0]?.fields.map((f) => f.label)).toEqual([
      "Books & bonus points",
      "Card points",
    ]);
  });

  it("sums Doomlings trait keys into Final score", () => {
    const normalized = normalizeComponentScores(
      {
        "Trait face values": 10,
        "Trait bonuses": 3,
        "Catastrophe effect": 2,
      },
      ["Final score"],
    );
    expect(normalized["Final score"]).toBe(15);
  });
});
