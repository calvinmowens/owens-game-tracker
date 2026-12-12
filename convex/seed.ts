import { mutation } from "./_generated/server";

/**
 * Idempotent seed: creates Calvin, Jenna, and starter games if the DB is empty.
 * Run once from the Convex dashboard or `npx convex run seed:seedAll`.
 *
 * Keep game names alphabetized — same set as src/data/seedGames.ts.
 */
const GAMES = [
  {
    name: "7 Wonders Duel",
    imageUrl: "/games/7-wonders-duel.png",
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
      "Civilian endgame. Coins VP = 1 per 3 coins. Military 0/2/5/10. Blue breaks ties.",
  },
  {
    name: "Carcassonne",
    imageUrl: "/games/carcassonne.png",
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 5,
    winnerRule: "highest" as const,
  },
  {
    name: "Catan",
    imageUrl: "/games/catan.png",
    components: ["Victory points"],
    minPlayers: 3,
    maxPlayers: 4,
    winnerRule: "highest" as const,
  },
  {
    name: "Desperate Oasis",
    imageUrl: "/games/desperate-oasis.png",
    components: ["Oasis cards", "Palm tokens"],
    minPlayers: 2,
    maxPlayers: 2,
    winnerRule: "highest" as const,
    notes:
      "Oasis card values + 1 VP per palm token after 3 rounds. VERIFY preferred component split.",
  },
  {
    name: "Doomlings",
    imageUrl: "/games/doomlings.png",
    components: [
      "Trait face values",
      "Trait bonuses",
      "Catastrophe effect",
    ],
    minPlayers: 2,
    maxPlayers: 6,
    winnerRule: "highest" as const,
    notes:
      "Catastrophe gold + trait faces + bonuses. VERIFY expansion scoring.",
  },
  {
    name: "Fruit Boss",
    imageUrl: "/games/fruit-boss.png",
    components: [
      "Fruit set 1",
      "Fruit set 2",
      "Fruit set 3",
      "Extra fruit (penalty)",
      "Hand leftover (penalty)",
    ],
    minPlayers: 2,
    maxPlayers: 4,
    winnerRule: "highest" as const,
    notes:
      "Top 3 suits score; extras and hand subtract (enter negatives). VERIFY vs your edition.",
  },
  {
    name: "Hand & Foot",
    imageUrl: "/games/hand-and-foot.png",
    components: ["Round 1", "Round 2", "Round 3", "Round 4"],
    minPlayers: 2,
    maxPlayers: 6,
    winnerRule: "highest" as const,
  },
  {
    name: "Lost Cities",
    imageUrl: "/games/lost-cities.png",
    components: ["Round 1", "Round 2", "Round 3"],
    minPlayers: 2,
    maxPlayers: 2,
    winnerRule: "highest" as const,
  },
  {
    name: "Ticket to Ride",
    imageUrl: "/games/ticket-to-ride.png",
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
].sort((a, b) => a.name.localeCompare(b.name));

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
