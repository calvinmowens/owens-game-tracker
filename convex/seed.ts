import { mutation } from "./_generated/server";

/**
 * Idempotent seed / refresh: ensures Calvin, Jenna, and starter games exist.
 * Existing games/players matched by name are patched so prod picks up
 * accentColor, avgPlayMinutes, etc. without wiping scores.
 *
 * Does NOT overwrite a player's chosen `color`, nor a custom photo
 * (`photoStorageId` or non-seed `photoUrl`).
 *
 * Usually you do not need to run this by hand: the app calls it when the
 * catalog looks empty/stale, and Vercel runs it after `convex deploy` when
 * CONVEX_DEPLOY_KEY is set. Manual: `npx convex run seed:seedAll` (dev)
 * or `… --prod` (production).
 */
const PLAYERS = [
  { name: "Calvin", color: "#1a1a1a", photoUrl: "/players/calvin.jpg" },
  { name: "Jenna", color: "#2d6a4f", photoUrl: "/players/jenna.jpg" },
];

const SEED_PHOTO_PREFIX = "/players/";

const GAMES = [
  {
    name: "7 Wonders Duel",
    imageUrl: "/games/7-wonders-duel.png",
    accentColor: "#3c746b",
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
    notes:
      "Civilian endgame. Coins VP = 1 per 3 coins. Military 0/2/5/10. Blue breaks ties.",
  },
  {
    name: "Carcassonne",
    imageUrl: "/games/carcassonne.png",
    accentColor: "#85a23c",
    avgPlayMinutes: 40,
    components: ["Final score"],
    minPlayers: 2,
    maxPlayers: 5,
    winnerRule: "highest" as const,
  },
  {
    name: "Catan",
    imageUrl: "/games/catan.png",
    accentColor: "#b71f2e",
    avgPlayMinutes: 75,
    components: ["Victory points"],
    minPlayers: 3,
    maxPlayers: 4,
    winnerRule: "highest" as const,
  },
  {
    name: "Desperate Oasis",
    imageUrl: "/games/desperate-oasis.png",
    accentColor: "#dd4402",
    avgPlayMinutes: 25,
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
    accentColor: "#9d0e1b",
    avgPlayMinutes: 45,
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
    accentColor: "#018d02",
    avgPlayMinutes: 30,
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
    accentColor: "#2a4d75",
    avgPlayMinutes: 90,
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
    winnerRule: "highest" as const,
    notes:
      "Four-deal game. Each round: Books & Bonus Points + Card Points (sum = round total).",
  },
  {
    name: "Lost Cities",
    imageUrl: "/games/lost-cities.png",
    accentColor: "#a4743b",
    avgPlayMinutes: 30,
    components: ["Round 1", "Round 2", "Round 3"],
    minPlayers: 2,
    maxPlayers: 2,
    winnerRule: "highest" as const,
  },
  {
    name: "Ticket to Ride",
    imageUrl: "/games/ticket-to-ride.png",
    accentColor: "#3d246b",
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
        notes: game.notes,
      });
      updated += 1;
    }

    return {
      ok: true,
      inserted,
      updated,
      playersInserted,
      playersUpdated,
    };
  },
});
