import type { GameInput } from "./types";

/**
 * Starter catalog with public scoring components.
 * Totals = sum of components; highest total wins unless noted.
 */
export const SEED_GAMES: GameInput[] = [
  {
    name: "Hand & Foot",
    components: ["Round 1", "Round 2", "Round 3", "Round 4"],
    minPlayers: 2,
    maxPlayers: 6,
    winnerRule: "highest",
    notes:
      "Four-deal game. Each round score includes melded card values, clean/dirty/wild pile bonuses, red threes, and going-out bonus, minus cards left in hand/foot.",
  },
  {
    name: "7 Wonders Duel",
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
      "Civilian endgame only. Coins VP = 1 per 3 coins. Military is 0/2/5/10 by Conflict pawn. Blue VP breaks ties.",
  },
  {
    name: "Scrabble",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 4,
    winnerRule: "highest",
    notes: "Sum of all word scores; unused tiles deduct from your total.",
  },
  {
    name: "Yahtzee",
    components: ["Upper section", "Lower section"],
    minPlayers: 1,
    maxPlayers: 8,
    winnerRule: "highest",
    notes:
      "Upper = ones–sixes (+35 bonus if ≥63). Lower = 3oak, 4oak, full house, straights, Yahtzee, chance.",
  },
  {
    name: "Rummy",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 6,
    winnerRule: "highest",
    notes:
      "House rules vary. Enter the agreed end-of-game total (or running points).",
  },
  {
    name: "Catan",
    components: ["Victory points"],
    minPlayers: 3,
    maxPlayers: 4,
    winnerRule: "highest",
    notes:
      "Settlements 1, cities 2, longest road 2, largest army 2, VP cards 1 each. First to 10 wins.",
  },
  {
    name: "Ticket to Ride",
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
      "Route points by length; tickets add or subtract; +10 longest continuous path (base game). Europe: leftover stations score.",
  },
  {
    name: "Cribbage",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 4,
    winnerRule: "highest",
    notes: "Race to 121 (or 61). Enter pegged end score.",
  },
  {
    name: "Qwirkle",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 4,
    winnerRule: "highest",
    notes:
      "Lines score by length; +6 for a Qwirkle (six of a kind). Highest total when tiles run out wins.",
  },
  {
    name: "Carcassonne",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 5,
    winnerRule: "highest",
    notes:
      "Cities, roads, monasteries, fields scored during/end of game. Highest meeple points wins.",
  },
];

export const SEED_PLAYERS = [
  { name: "Calvin", color: "#1a1a1a" },
  { name: "Jenna", color: "#2d6a4f" },
] as const;
