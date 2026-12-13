import { describe, expect, it } from "vitest";
import { gameArtPath, SEED_GAMES } from "./seedGames";

const EXPECTED_NAMES = [
  "7 Wonders Duel",
  "Carcassonne",
  "Catan",
  "Desperate Oasis",
  "Doomlings",
  "Fruit Boss",
  "Hand & Foot",
  "Lost Cities",
  "Ticket to Ride",
];

describe("SEED_GAMES catalog", () => {
  it("contains exactly the required games", () => {
    expect(SEED_GAMES.map((g) => g.name)).toEqual(EXPECTED_NAMES);
  });

  it("is sorted alphabetically by name", () => {
    const names = SEED_GAMES.map((g) => g.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("gives Hand & Foot two fields per round and 7 Wonders Duel its civilian lines", () => {
    const hand = SEED_GAMES.find((g) => g.name === "Hand & Foot")!;
    expect(hand.components).toEqual([
      "Round 1 Books & Bonus Points",
      "Round 1 Points Card",
      "Round 2 Books & Bonus Points",
      "Round 2 Points Card",
      "Round 3 Books & Bonus Points",
      "Round 3 Points Card",
      "Round 4 Books & Bonus Points",
      "Round 4 Points Card",
    ]);

    const duel = SEED_GAMES.find((g) => g.name === "7 Wonders Duel")!;
    expect(duel.components).toEqual([
      "Blue cards",
      "Green cards",
      "Yellow cards",
      "Purple cards",
      "Progress tokens",
      "Wonders",
      "Coins (VP)",
      "Military",
    ]);
    expect(duel.instantVictories).toEqual([
      "Military victory",
      "Science victory",
    ]);
  });

  it("maps each game to a /games/*.png art path (cover mode assets)", () => {
    for (const game of SEED_GAMES) {
      expect(game.imageUrl).toMatch(/^\/games\/.+\.png$/);
      expect(game.imageUrl).toBe(gameArtPath(game.name));
      expect(game.accentColor).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(game.avgPlayMinutes).toBeGreaterThan(0);
    }
    expect(gameArtPath("Hand & Foot")).toBe("/games/hand-and-foot.png");
    expect(gameArtPath("Desperate Oasis")).toBe("/games/desperate-oasis.png");
  });
});

