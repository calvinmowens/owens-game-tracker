import { resolveGameArtPath, SEED_GAME_COLORS } from "./artConfig";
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

function withSeedColor(game: GameInput): GameInput {
  const color = SEED_GAME_COLORS[game.name];
  return color ? { ...game, accentColor: color.accentColor } : game;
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
        "Civilian endgame. Coins VP = 1 per 3 coins. Military 0/2/5/10 by Conflict pawn. Blue VP breaks ties.",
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
      components: ["Round 1", "Round 2", "Round 3", "Round 4"],
      minPlayers: 2,
      maxPlayers: 6,
      winnerRule: "highest",
      notes:
        "Four-deal game. Each round: melded card values, pile bonuses, red threes, going-out, minus leftover cards.",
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
  .map(withSeedColor)
  .slice()
  .sort((a, b) => a.name.localeCompare(b.name));

export const SEED_PLAYERS = [
  { name: "Calvin", color: "#1a1a1a" },
  { name: "Jenna", color: "#2d6a4f" },
] as const;
