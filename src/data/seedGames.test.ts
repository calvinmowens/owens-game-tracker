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
