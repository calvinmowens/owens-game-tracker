import { mutation } from "./_generated/server";

/**
 * Idempotent seed: creates Calvin, Jenna, and starter games if the DB is empty.
 * Run once from the Convex dashboard or `npx convex run seed:seedAll`.
 */
const GAMES = [
  {
    name: "Hand & Foot",
    components: ["Round 1", "Round 2", "Round 3", "Round 4"],
    minPlayers: 2,
    maxPlayers: 6,
    winnerRule: "highest" as const,
    notes:
      "Four-deal game. Each round includes meld values, pile bonuses, red threes, going-out, minus leftover cards.",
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
    winnerRule: "highest" as const,
    notes:
      "Civilian scoring. Coins VP = 1 per 3 coins. Military 0/2/5/10. Blue breaks ties.",
  },
  {
    name: "Scrabble",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 4,
    winnerRule: "highest" as const,
  },
  {
    name: "Yahtzee",
    components: ["Upper section", "Lower section"],
    minPlayers: 1,
    maxPlayers: 8,
    winnerRule: "highest" as const,
  },
  {
    name: "Rummy",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 6,
    winnerRule: "highest" as const,
  },
  {
    name: "Catan",
    components: ["Victory points"],
    minPlayers: 3,
    maxPlayers: 4,
    winnerRule: "highest" as const,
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
    winnerRule: "highest" as const,
  },
  {
    name: "Cribbage",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 4,
    winnerRule: "highest" as const,
  },
  {
    name: "Qwirkle",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 4,
    winnerRule: "highest" as const,
  },
  {
    name: "Carcassonne",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 5,
    winnerRule: "highest" as const,
  },
];

export const seedAll = mutation({
  args: {},
  handler: async (ctx) => {
    const existingPlayers = await ctx.db.query("players").collect();
    if (existingPlayers.length === 0) {
      await ctx.db.insert("players", { name: "Calvin" });
      await ctx.db.insert("players", { name: "Jenna" });
    }

    const existingGames = await ctx.db.query("games").collect();
    if (existingGames.length === 0) {
      for (const game of GAMES) {
        await ctx.db.insert("games", game);
      }
    }

    return { ok: true };
  },
});
