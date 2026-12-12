import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Core tables:
 * - games: catalog of supported games + scoring components
 * - players: people who play (seeded with Calvin & Jenna)
 * - scores: one recorded play session
 */
export default defineSchema({
  games: defineTable({
    name: v.string(),
    /** Optional Convex storage id or data-URL / path for art */
    imageStorageId: v.optional(v.id("_storage")),
    imageUrl: v.optional(v.string()),
    /** Hex accent for initials icons (cover-derived for seeded games). */
    accentColor: v.optional(v.string()),
    /** Ordered scoring line items the user fills in */
    components: v.array(v.string()),
    minPlayers: v.number(),
    maxPlayers: v.number(),
    /** Default: highest total wins. "lowest" for games like golf. */
    winnerRule: v.union(v.literal("highest"), v.literal("lowest")),
    notes: v.optional(v.string()),
  }).index("by_name", ["name"]),

  players: defineTable({
    name: v.string(),
    photoStorageId: v.optional(v.id("_storage")),
    photoUrl: v.optional(v.string()),
  }).index("by_name", ["name"]),

  scores: defineTable({
    gameId: v.id("games"),
    playedAt: v.number(), // ms since epoch
    entries: v.array(
      v.object({
        playerId: v.id("players"),
        /** Map of component name -> points for that component */
        componentScores: v.record(v.string(), v.number()),
        total: v.number(),
      }),
    ),
    winnerIds: v.array(v.id("players")),
    notes: v.optional(v.string()),
  })
    .index("by_playedAt", ["playedAt"])
    .index("by_game", ["gameId"]),
});
