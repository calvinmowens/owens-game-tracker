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
  "Five Crowns": 30,
  "Fruit Boss": 30,
  "Hand & Foot": 90,
  Jaipur: 30,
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
      components: [
        "Cities",
        "Settlements",
        "Development cards",
        "Longest road",
        "Largest army",
      ],
      minPlayers: 3,
      maxPlayers: 4,
      winnerRule: "highest",
      notes:
        "Enter VP from each source (cities 2, settlements 1, VP cards, longest road 2, largest army 2). Highest total wins.",
    },
    {
      name: "Desperate Oasis",
      imageUrl: gameArtPath("Desperate Oasis"),
      components: [
        "Round 1 oasis cards",
        "Round 1 palm tokens",
        "Round 2 oasis cards",
        "Round 2 palm tokens",
        "Round 3 oasis cards",
        "Round 3 palm tokens",
      ],
      minPlayers: 2,
      maxPlayers: 2,
      winnerRule: "highest",
      notes:
        "Three rounds. Each round: oasis card values + 1 VP per palm token.",
    },
    {
      name: "Doomlings",
      imageUrl: gameArtPath("Doomlings"),
      components: [
        "Trait score",
        "Variable trait score (+)",
        "Drop of Life score",
        "Trinket score",
        "World's End effects",
        "Negative opponent effects",
      ],
      minPlayers: 2,
      maxPlayers: 6,
      winnerRule: "highest",
      notes:
        "Sum all six lines; enter Negative opponent effects as a negative (use +/−). Highest total wins.",
    },
    {
      name: "Five Crowns",
      imageUrl: gameArtPath("Five Crowns"),
      components: [
        "Round 1",
        "Round 2",
        "Round 3",
        "Round 4",
        "Round 5",
        "Round 6",
        "Round 7",
        "Round 8",
        "Round 9",
        "Round 10",
        "Round 11",
      ],
      minPlayers: 2,
      maxPlayers: 2,
      winnerRule: "lowest",
      notes:
        "Eleven rounds (3s through Kings). Enter each round’s points; lowest total wins.",
    },
    {
      name: "Fruit Boss",
      imageUrl: gameArtPath("Fruit Boss"),
      components: ["Round 1", "Round 2", "Round 3", "Round 4"],
      minPlayers: 2,
      maxPlayers: 4,
      winnerRule: "highest",
      notes: "Four-round game. Enter each round total.",
    },
    {
      name: "Hand & Foot",
      imageUrl: gameArtPath("Hand & Foot"),
      components: [
        "Round 1 Books & bonus points",
        "Round 1 Card points",
        "Round 2 Books & bonus points",
        "Round 2 Card points",
        "Round 3 Books & bonus points",
        "Round 3 Card points",
        "Round 4 Books & bonus points",
        "Round 4 Card points",
      ],
      minPlayers: 2,
      maxPlayers: 6,
      winnerRule: "highest",
      notes:
        "Four-deal game. Each round: Books & bonus points + Card points (sum = round total). Card values, pile bonuses, red threes, going-out, minus leftovers.",
    },
    {
      name: "Jaipur",
      imageUrl: gameArtPath("Jaipur"),
      components: ["Round 1", "Round 2", "Round 3", "Round 4"],
      minPlayers: 2,
      maxPlayers: 2,
      winnerRule: "highest",
      notes: "Four-round game. Enter each round’s rupees; higher total wins.",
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
