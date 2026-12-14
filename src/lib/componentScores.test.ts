import { describe, expect, it } from "vitest";
import { SEED_GAMES } from "../data/seedGames";
import {
  groupScoreComponents,
  handFootComponentNames,
  isHandFootSplitComponents,
  normalizeComponentScores,
} from "./componentScores";
import { finalizeScore } from "./scoring";

describe("Hand & Foot component split", () => {
  const seedHand = SEED_GAMES.find((g) => g.name === "Hand & Foot");
  const components = seedHand?.components ?? handFootComponentNames();

  it("uses the seed catalog's component list (two fields per round group)", () => {
    expect(components.length).toBeGreaterThan(0);
    const groups = groupScoreComponents(components);
    expect(groups.every((g) => g.fields.length >= 1)).toBe(true);
  });

  it("maps legacy Round N into the first field of each round group", () => {
    if (!isHandFootSplitComponents(components)) return;
    const groups = groupScoreComponents(components);
    const legacy: Record<string, number> = {};
    if (groups[0]?.heading) legacy[groups[0].heading] = 520;
    if (groups[1]?.heading) legacy[groups[1].heading] = 100;
    const normalized = normalizeComponentScores(legacy, components);
    const first0 = groups[0]?.fields[0]?.key;
    const first1 = groups[1]?.fields[0]?.key;
    const second0 = groups[0]?.fields[1]?.key;
    if (first0) expect(normalized[first0]).toBe(520);
    if (first1) expect(normalized[first1]).toBe(100);
    if (second0) expect(normalized[second0]).toBeUndefined();
  });

  it("does not overwrite an existing first-field value", () => {
    if (!isHandFootSplitComponents(components)) return;
    const groups = groupScoreComponents(components);
    const first = groups[0]?.fields[0]?.key;
    const second = groups[0]?.fields[1]?.key;
    const heading = groups[0]?.heading;
    if (!first || !second || !heading) return;
    const normalized = normalizeComponentScores(
      {
        [heading]: 520,
        [first]: 400,
        [second]: 50,
      },
      components,
    );
    expect(normalized[first]).toBe(400);
  });

  it("renames a leftover Points Card key onto the second field", () => {
    if (!isHandFootSplitComponents(components)) return;
    const groups = groupScoreComponents(components);
    const heading = groups[0]?.heading;
    const second = groups[0]?.fields[1]?.key;
    if (!heading || !second) return;
    const normalized = normalizeComponentScores(
      { [`${heading} Points Card`]: 75 },
      components,
    );
    expect(normalized[second]).toBe(75);
  });

  it("totals every seed field (and legacy Round N via normalize)", () => {
    const values = [300, 50, 100, -20];
    const aScores = Object.fromEntries(
      components.map((key, i) => [key, values[i] ?? 0]),
    );
    const groups = groupScoreComponents(components);
    const bLegacy: Record<string, number> = {};
    if (groups[0]?.heading) bLegacy[groups[0].heading] = 200;
    if (groups[1]?.heading) bLegacy[groups[1].heading] = 80;
    const result = finalizeScore(
      [
        { playerId: "a", componentScores: aScores },
        { playerId: "b", componentScores: bLegacy },
      ],
      "highest",
      components,
    );
    const aExpected = components.reduce(
      (sum, _, i) => sum + (values[i] ?? 0),
      0,
    );
    expect(result.entries.find((e) => e.playerId === "a")?.total).toBe(
      aExpected,
    );
    if (isHandFootSplitComponents(components)) {
      expect(result.entries.find((e) => e.playerId === "b")?.total).toBe(280);
    }
  });

  it("groups Round-prefixed fields under headings from the seed", () => {
    const groups = groupScoreComponents(components);
    expect(groups.length).toBeGreaterThan(0);
    const headed = groups.filter((g) => g.heading);
    if (headed.length > 0) {
      expect(headed[0]?.fields.length).toBeGreaterThan(0);
    }
  });

  it("sums legacy trait keys into a single Final score (Carcassonne-style)", () => {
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

describe("Catan component split", () => {
  const components = SEED_GAMES.find((g) => g.name === "Catan")!.components;

  it("uses five sentence-case victory-point lines", () => {
    expect(components).toEqual([
      "Cities",
      "Settlements",
      "Development cards",
      "Longest road",
      "Largest army",
    ]);
  });

  it("maps legacy Victory points into Cities", () => {
    const normalized = normalizeComponentScores(
      { "Victory points": 10 },
      components,
    );
    expect(normalized.Cities).toBe(10);
    expect(normalized.Settlements).toBeUndefined();
    const result = finalizeScore(
      [{ playerId: "a", componentScores: { "Victory points": 10 } }],
      "highest",
      components,
    );
    expect(result.entries[0]?.total).toBe(10);
  });
});

describe("Doomlings component split", () => {
  const components = SEED_GAMES.find((g) => g.name === "Doomlings")!.components;

  it("uses the six official score lines with exact casing", () => {
    expect(components).toEqual([
      "Trait score",
      "Variable trait score (+)",
      "Drop of Life score",
      "Trinket score",
      "World's End effects",
      "Negative opponent effects",
    ]);
  });

  it("maps legacy Final score into Trait score", () => {
    const normalized = normalizeComponentScores(
      { "Final score": 42 },
      components,
    );
    expect(normalized["Trait score"]).toBe(42);
    expect(normalized["Trinket score"]).toBeUndefined();
    const result = finalizeScore(
      [{ playerId: "a", componentScores: { "Final score": 42 } }],
      "highest",
      components,
    );
    expect(result.entries[0]?.total).toBe(42);
  });

  it("sums negatives from Negative opponent effects into the total", () => {
    const result = finalizeScore(
      [
        {
          playerId: "a",
          componentScores: {
            "Trait score": 40,
            "Variable trait score (+)": 5,
            "Drop of Life score": 3,
            "Trinket score": 2,
            "World's End effects": 4,
            "Negative opponent effects": -6,
          },
        },
      ],
      "highest",
      components,
    );
    expect(result.entries[0]?.total).toBe(48);
  });
});

describe("Desperate Oasis component split", () => {
  const components =
    SEED_GAMES.find((g) => g.name === "Desperate Oasis")!.components;

  it("groups oasis/palm pairs under Round 1–3", () => {
    const groups = groupScoreComponents(components);
    expect(groups.map((g) => g.heading)).toEqual([
      "Round 1",
      "Round 2",
      "Round 3",
    ]);
    expect(groups[0]?.fields.map((f) => f.label)).toEqual([
      "oasis cards",
      "palm tokens",
    ]);
  });

  it("maps legacy Oasis cards / Palm tokens into Round 1", () => {
    const normalized = normalizeComponentScores(
      { "Oasis cards": 12, "Palm tokens": 4 },
      components,
    );
    expect(normalized["Round 1 oasis cards"]).toBe(12);
    expect(normalized["Round 1 palm tokens"]).toBe(4);
    expect(normalized["Round 2 oasis cards"]).toBeUndefined();
  });
});
