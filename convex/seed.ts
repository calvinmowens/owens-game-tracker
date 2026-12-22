import { mutation } from "./_generated/server";

/**
 * Idempotent seed / refresh: ensures Calvin, Jenna, and starter games exist.
 * Existing games/players matched by name are patched so prod picks up
 * accentColor, avgPlayMinutes, etc. without wiping scores.
 *
 * Does NOT overwrite a player's chosen `color`, nor a custom photo
 * (`photoStorageId` or non-seed `photoUrl`).
 *
 * Run: `npx convex run seed:seedAll` (dev) or `… --prod` (production).
 */
const PLAYERS = [
  { name: "Jenna", color: "#2d6a4f", photoUrl: "/players/jenna.jpg" },
  { name: "Calvin", color: "#1a1a1a", photoUrl: "/players/calvin.jpg" },
];

const SEED_PHOTO_PREFIX = "/players/";

const GAMES = [
  {
    name: "7 Wonders Duel",
    imageUrl: "/games/7-wonders-duel.png",
    accentColor: "#45936e",
    avgPlayMinutes: 30,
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
    winnerRule: "highest" as const,
    tiebreakerComponent: "Blue cards",
    notes:
      "Civilian endgame. Coins VP = 1 per 3 coins. Military 0/2/5/10. Blue breaks ties.",
  },
  {
    name: "Carcassonne",
    imageUrl: "/games/carcassonne.png",
    accentColor: "#8db628",
    avgPlayMinutes: 40,
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 5,
    winnerRule: "highest" as const,
  },
  {
    name: "Catan",
    imageUrl: "/games/catan.png",
    accentColor: "#d4a12d",
    avgPlayMinutes: 75,
    components: [
      "Cities",
      "Settlements",
      "Development cards",
      "Longest road",
      "Largest army",
    ],
    minPlayers: 3,
    maxPlayers: 4,
    winnerRule: "highest" as const,
    notes:
      "Enter VP from each source (cities 2, settlements 1, VP cards, longest road 2, largest army 2). Highest total wins.",
  },
  {
    name: "Desperate Oasis",
    imageUrl: "/games/desperate-oasis.png",
    accentColor: "#f87d17",
    avgPlayMinutes: 25,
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
    winnerRule: "highest" as const,
    notes:
      "Three rounds. Each round: oasis card values + 1 VP per palm token.",
  },
  {
    name: "Doomlings",
    imageUrl: "/games/doomlings.png",
    accentColor: "#fd567e",
    avgPlayMinutes: 45,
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
    winnerRule: "highest" as const,
    notes:
      "Sum all six lines; enter Negative opponent effects as a negative (use +/−). Highest total wins.",
  },
  {
    name: "Five Crowns",
    imageUrl: "/games/five-crowns.png",
    accentColor: "#903d99",
    avgPlayMinutes: 30,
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
    winnerRule: "lowest" as const,
    notes:
      "Eleven rounds (3s through Kings). Enter each round’s points; lowest total wins.",
  },
  {
    name: "Fruit Boss",
    imageUrl: "/games/fruit-boss.png",
    accentColor: "#4822c7",
    avgPlayMinutes: 30,
    components: ["Round 1", "Round 2", "Round 3", "Round 4"],
    minPlayers: 2,
    maxPlayers: 4,
    winnerRule: "highest" as const,
    notes: "Four-round game. Enter each round total.",
  },
  {
    name: "Hand & Foot",
    imageUrl: "/games/hand-and-foot.png",
    accentColor: "#f42a2a",
    avgPlayMinutes: 90,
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
    winnerRule: "highest" as const,
    notes:
      "Four-deal game. Each round: Books & bonus points + Card points (sum = round total).",
  },
  {
    name: "Jaipur",
    imageUrl: "/games/jaipur.png",
    accentColor: "#e17bbf",
    avgPlayMinutes: 30,
    components: ["Round 1", "Round 2", "Round 3", "Round 4"],
    minPlayers: 2,
    maxPlayers: 2,
    winnerRule: "highest" as const,
    notes: "Four-round game. Enter each round’s rupees; higher total wins.",
  },
  {
    name: "Lost Cities",
    imageUrl: "/games/lost-cities.png",
    accentColor: "#9a3e3a",
    avgPlayMinutes: 30,
    components: ["Round 1", "Round 2", "Round 3"],
    minPlayers: 2,
    maxPlayers: 2,
    winnerRule: "highest" as const,
  },
  {
    name: "Ticket to Ride",
    imageUrl: "/games/ticket-to-ride.png",
    accentColor: "#94d5ff",
    avgPlayMinutes: 60,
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

function isSeedPhotoUrl(url: string | undefined): boolean {
  return !url || url.startsWith(SEED_PHOTO_PREFIX);
}

export const seedAll = mutation({
  args: {},
  handler: async (ctx) => {
    const existingPlayers = await ctx.db.query("players").collect();
    const playersByName = new Map(existingPlayers.map((p) => [p.name, p]));
    let playersInserted = 0;
    let playersUpdated = 0;

    for (const player of PLAYERS) {
      const prior = playersByName.get(player.name);
      if (!prior) {
        await ctx.db.insert("players", player);
        playersInserted += 1;
        continue;
      }

      const patch: {
        color?: string;
        photoUrl?: string;
      } = {};
      // Fill missing color only — never overwrite a user's choice.
      if (!prior.color) patch.color = player.color;
      // Never overwrite uploaded / custom photos; refresh seed photo path only
      // when still on a seed asset (or unset).
      if (!prior.photoStorageId && isSeedPhotoUrl(prior.photoUrl)) {
        patch.photoUrl = player.photoUrl;
      }
      if (Object.keys(patch).length > 0) {
        await ctx.db.patch(prior._id, patch);
        playersUpdated += 1;
      }
    }

    const existingGames = await ctx.db.query("games").collect();
    const byName = new Map(existingGames.map((g) => [g.name, g]));

    // Rename legacy titles onto current catalog names before upsert.
    // Example: early seeds used "Oasis"; catalog is now "Desperate Oasis".
    const GAME_RENAMES: Record<string, string> = {
      Oasis: "Desperate Oasis",
    };
    let renamed = 0;
    for (const [from, to] of Object.entries(GAME_RENAMES)) {
      const prior = byName.get(from);
      if (!prior) continue;
      if (byName.has(to)) {
        // Canonical row already exists — leave the legacy row alone so we
        // don't orphan scores; Settings can delete the duplicate later.
        continue;
      }
      await ctx.db.patch(prior._id, { name: to });
      byName.delete(from);
      byName.set(to, { ...prior, name: to });
      renamed += 1;
    }

    let inserted = 0;
    let updated = 0;

    for (const game of GAMES) {
      const prior = byName.get(game.name);
      if (!prior) {
        await ctx.db.insert("games", game);
        inserted += 1;
        continue;
      }
      await ctx.db.patch(prior._id, {
        imageUrl: game.imageUrl,
        accentColor: game.accentColor,
        avgPlayMinutes: game.avgPlayMinutes,
        instantVictories: game.instantVictories,
        components: game.components,
        minPlayers: game.minPlayers,
        maxPlayers: game.maxPlayers,
        winnerRule: game.winnerRule,
        tiebreakerComponent: game.tiebreakerComponent,
        notes: game.notes,
      });
      updated += 1;
    }

    return {
      ok: true,
      inserted,
      updated,
      renamed,
      playersInserted,
      playersUpdated,
    };
  },
});
