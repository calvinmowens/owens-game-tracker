import { describe, expect, it } from "vitest";
import { gameArtPath, SEED_GAMES } from "./seedGames";

describe("SEED_GAMES catalog integrity", () => {
  it("has unique non-empty game names", () => {
    const names = SEED_GAMES.map((g) => g.name);
    expect(names.every((n) => n.trim().length > 0)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });

  it("is sorted alphabetically by name", () => {
    const names = SEED_GAMES.map((g) => g.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("gives Jaipur four round lines like Fruit Boss", () => {
    expect(SEED_GAMES.find((g) => g.name === "Jaipur")!.components).toEqual([
      "Round 1",
      "Round 2",
      "Round 3",
      "Round 4",
    ]);
  });

  it("adds Five Crowns as eleven rounds with lowest total wins", () => {
    const five = SEED_GAMES.find((g) => g.name === "Five Crowns")!;
    expect(five.components).toEqual(
      Array.from({ length: 11 }, (_, i) => `Round ${i + 1}`),
    );
    expect(five.winnerRule).toBe("lowest");
    expect(five.minPlayers).toBe(2);
    expect(five.maxPlayers).toBe(2);
  });

  it("splits Desperate Oasis into three round card/token pairs", () => {
    expect(
      SEED_GAMES.find((g) => g.name === "Desperate Oasis")!.components,
    ).toEqual([
      "Round 1 oasis cards",
      "Round 1 palm tokens",
      "Round 2 oasis cards",
      "Round 2 palm tokens",
      "Round 3 oasis cards",
      "Round 3 palm tokens",
    ]);
  });

  it("splits Doomlings into six score lines", () => {
    expect(SEED_GAMES.find((g) => g.name === "Doomlings")!.components).toEqual([
      "Trait score",
      "Variable trait score (+)",
      "Drop of Life score",
      "Trinket score",
      "World's End effects",
      "Negative opponent effects",
    ]);
  });

  it("splits Catan into five victory-point sources", () => {
    expect(SEED_GAMES.find((g) => g.name === "Catan")!.components).toEqual([
      "Cities",
      "Settlements",
      "Development cards",
      "Longest road",
      "Largest army",
    ]);
  });

  it("seeds 7 Wonders Duel with Blue cards as tiebreaker", () => {
    const duel = SEED_GAMES.find((g) => g.name === "7 Wonders Duel")!;
    expect(duel.tiebreakerComponent).toBe("Blue cards");
    expect(duel.components).toContain("Blue cards");
  });

  it("gives every game at least one scoring component", () => {
    for (const game of SEED_GAMES) {
      expect(game.components.length, game.name).toBeGreaterThan(0);
    }
  });

  it("does not duplicate component names within a game", () => {
    for (const game of SEED_GAMES) {
      const names = game.components;
      expect(
        new Set(names).size,
        `${game.name} has duplicate components`,
      ).toBe(names.length);
      expect(names.every((n) => n.trim().length > 0), game.name).toBe(true);
    }
  });

  it("maps each game to a /games/*.png art path (cover mode assets)", () => {
    for (const game of SEED_GAMES) {
      expect(game.imageUrl).toMatch(/^\/games\/.+\.png$/);
      expect(game.imageUrl).toBe(gameArtPath(game.name));
      expect(game.accentColor).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(game.avgPlayMinutes).toBeGreaterThan(0);
    }
  });
});
