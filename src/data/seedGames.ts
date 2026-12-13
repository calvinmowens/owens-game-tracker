import { resolveGameArtPath, SEED_GAME_COLORS } from "./artConfig";
import { DEFAULT_PLAYER_PHOTOS } from "./playerPhotos";
import type { GameInput } from "./types";

/** Map display name → static asset under /public/games/ (kept for cover mode). */
export function gameArtPath(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `/games/${slug}.png`;
}

/** Apply artConfig toggle (pixelated vs original crop). */
export function resolveSeedArtUrl(path: string): string {
  return resolveGameArtPath(path);
}

export const FALLBACK_GAME_ART = "/games/fallback.png";

/**
 * Typical play times (minutes) from BGG / publisher averages for 2–4 players
 * where applicable. Seeded onto games as avgPlayMinutes.
 */
export const SEED_AVG_PLAY_MINUTES: Record<string, number> = {
  "7 Wonders Duel": 30,
  Carcassonne: 40,
  Catan: 75,
  "Desperate Oasis": 25,
  Doomlings: 45,
  "Fruit Boss": 30,
  "Hand & Foot": 90,
  "Lost Cities": 30,
  "Ticket to Ride": 60,
};

function withSeedExtras(game: GameInput): GameInput {
  const color = SEED_GAME_COLORS[game.name];
  const avg = SEED_AVG_PLAY_MINUTES[game.name];
  return {
    ...game,
    ...(color ? { accentColor: color.accentColor } : {}),
    ...(avg !== undefined ? { avgPlayMinutes: avg } : {}),
  };
}

/**
 * Starter catalog — sorted alphabetically by `name`
 * so Log tab order matches without relying on locale quirks.
 */
export const SEED_GAMES: GameInput[] = (
  [
    {
      name: "7 Wonders Duel",
      imageUrl: gameArtPath("7 Wonders Duel"),
      instantVictories: ["Military victory", "Science victory"],
      components: [
        "Blue cards",
        "Green cards",
        "Yellow cards",
        "Purple cards",
        "Progress tokens",
        "Wonders",
        "Coins (VP)",
        "Military",
      ],
      minPlayers: 2,
      maxPlayers: 2,
      winnerRule: "highest",
      notes:
        "Civilian endgame. Coins VP = 1 per 3 coins. Military 0/2/5/10 by Conflict pawn. Blue VP breaks ties. Military or Science victory ends the game early.",
    },
    {
      name: "Carcassonne",
      imageUrl: gameArtPath("Carcassonne"),
      components: ["Final score"],
      minPlayers: 2,
      maxPlayers: 5,
      winnerRule: "highest",
      notes:
        "Cities, roads, monasteries, and fields scored during/end of game. Enter the final meeple total.",
    },
    {
      name: "Catan",
      imageUrl: gameArtPath("Catan"),
      components: ["Victory points"],
      minPlayers: 3,
      maxPlayers: 4,
      winnerRule: "highest",
      notes:
        "Settlements 1, cities 2, longest road 2, largest army 2, VP cards 1 each. First to 10 wins.",
    },
    {
      name: "Desperate Oasis",
      imageUrl: gameArtPath("Desperate Oasis"),
      components: ["Oasis cards", "Palm tokens"],
      minPlayers: 2,
      maxPlayers: 2,
      winnerRule: "highest",
      notes:
        "After 3 rounds: sum claimed oasis card values + 1 VP per palm token. VERIFY with your rulebook if you prefer per-round lines.",
    },
    {
      name: "Doomlings",
      imageUrl: gameArtPath("Doomlings"),
      components: [
        "Trait face values",
        "Trait bonuses",
        "Catastrophe effect",
      ],
      minPlayers: 2,
      maxPlayers: 6,
      winnerRule: "highest",
      notes:
        "Final score = catastrophe gold effect + trait face values + Drop of Life / trait bonuses. VERIFY expansion quirks.",
    },
    {
      name: "Fruit Boss",
      imageUrl: gameArtPath("Fruit Boss"),
      components: [
        "Fruit set 1",
        "Fruit set 2",
        "Fruit set 3",
        "Extra fruit (penalty)",
        "Hand leftover (penalty)",
      ],
      minPlayers: 2,
      maxPlayers: 4,
      winnerRule: "highest",
      notes:
        "Top 3 suits: highest card × count. Extra suits and hand cards subtract. VERIFY multipliers vs your edition; enter penalties as negative numbers.",
    },
    {
      name: "Hand & Foot",
      imageUrl: gameArtPath("Hand & Foot"),
      components: [
        "Round 1 Books & Bonus Points",
        "Round 1 Card Points",
        "Round 2 Books & Bonus Points",
        "Round 2 Card Points",
        "Round 3 Books & Bonus Points",
        "Round 3 Card Points",
        "Round 4 Books & Bonus Points",
        "Round 4 Card Points",
      ],
      minPlayers: 2,
      maxPlayers: 6,
      winnerRule: "highest",
      notes:
        "Four-deal game. Each round: Books & Bonus Points + Card Points (sum = round total). Card values, pile bonuses, red threes, going-out, minus leftovers.",
    },
    {
      name: "Lost Cities",
      imageUrl: gameArtPath("Lost Cities"),
      components: ["Round 1", "Round 2", "Round 3"],
      minPlayers: 2,
      maxPlayers: 2,
      winnerRule: "highest",
      notes:
        "Usually three rounds. Per expedition: (sum − 20) × (wagers+1), +20 if ≥8 cards; enter the round total.",
    },
    {
      name: "Ticket to Ride",
      imageUrl: gameArtPath("Ticket to Ride"),
      components: [
        "Completed routes",
        "Destination tickets",
        "Longest route bonus",
        "Station leftover",
      ],
      minPlayers: 2,
      maxPlayers: 5,
      winnerRule: "highest",
      notes:
        "Route points by length; tickets add/subtract; +10 longest path (base). Europe: leftover stations score.",
    },
  ] satisfies GameInput[]
)
  .map(withSeedExtras)
  .slice()
  .sort((a, b) => a.name.localeCompare(b.name));

export const SEED_PLAYERS = [
  {
    name: "Calvin",
    color: "#1a1a1a",
    photoUrl: DEFAULT_PLAYER_PHOTOS.Calvin,
  },
  {
    name: "Jenna",
    color: "#2d6a4f",
    photoUrl: DEFAULT_PLAYER_PHOTOS.Jenna,
  },
] as const;
