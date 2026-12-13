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
  "Jaipur",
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
      "Round 1 Books & bonus points",
      "Round 1 Card points",
      "Round 2 Books & bonus points",
      "Round 2 Card points",
      "Round 3 Books & bonus points",
      "Round 3 Card points",
      "Round 4 Books & bonus points",
      "Round 4 Card points",
    ]);
    expect(SEED_GAMES.find((g) => g.name === "Fruit Boss")!.components).toEqual(
      ["Round 1", "Round 2", "Round 3", "Round 4"],
    );
    expect(SEED_GAMES.find((g) => g.name === "Doomlings")!.components).toEqual([
      "Final score",
    ]);
    expect(SEED_GAMES.find((g) => g.name === "Jaipur")!.components).toEqual([
      "Round 1",
      "Round 2",
      "Round 3",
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

