import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Core tables:
 * - games: catalog of supported games + scoring components
 * - players: people who play (seeded with Calvin & Jenna)
 * - scores: one recorded play session (completed or in_progress draft)
 */
export default defineSchema({
  games: defineTable({
    name: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    imageUrl: v.optional(v.string()),
    accentColor: v.optional(v.string()),
    avgPlayMinutes: v.optional(v.number()),
    components: v.array(v.string()),
    minPlayers: v.number(),
    maxPlayers: v.number(),
    winnerRule: v.union(v.literal("highest"), v.literal("lowest")),
    notes: v.optional(v.string()),
    /** Optional instant-win checkbox labels (e.g. 7WD Military / Science). */
    instantVictories: v.optional(v.array(v.string())),
  }).index("by_name", ["name"]),

  players: defineTable({
    name: v.string(),
    /** Hex color for analytics charts (e.g. #1a1a1a). */
    color: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
    photoUrl: v.optional(v.string()),
  }).index("by_name", ["name"]),

  scores: defineTable({
    gameId: v.id("games"),
    playedAt: v.number(),
    entries: v.array(
      v.object({
        playerId: v.id("players"),
        componentScores: v.record(v.string(), v.number()),
        total: v.number(),
        /** Optional instant-win label; omit/null = points decide. */
        instantVictory: v.optional(v.union(v.string(), v.null())),
      }),
    ),
    winnerIds: v.array(v.id("players")),
    notes: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("in_progress"), v.literal("completed")),
    ),
    /**
     * Stable idempotency key for one-off historical imports
     * (e.g. "hand-and-foot-1:42"). Not used by seed:seedAll.
     */
    importKey: v.optional(v.string()),
  })
    .index("by_playedAt", ["playedAt"])
    .index("by_game", ["gameId"])
    .index("by_importKey", ["importKey"]),
});
