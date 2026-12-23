import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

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

    instantVictories: v.optional(v.array(v.string())),
    // Ordered component names used only when final totals tie.
    tiebreakerComponents: v.optional(v.array(v.string())),
    // Leftover from the reverted single-component field (PRs #21–#25).
    // Kept optional so existing prod game docs still validate on deploy.
    tiebreakerComponent: v.optional(v.string()),
  }).index("by_name", ["name"]),

  players: defineTable({
    name: v.string(),

    color: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
    photoUrl: v.optional(v.string()),
  }).index("by_name", ["name"]),

  scores: defineTable({
    gameId: v.id("games"),
    playedAt: v.number(),

    startedAt: v.optional(v.number()),
    entries: v.array(
      v.object({
        playerId: v.id("players"),
        componentScores: v.record(v.string(), v.number()),
        total: v.number(),

        instantVictory: v.optional(v.union(v.string(), v.null())),
      }),
    ),
    winnerIds: v.array(v.id("players")),
    notes: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("in_progress"), v.literal("completed")),
    ),

    importKey: v.optional(v.string()),
  })
    .index("by_playedAt", ["playedAt"])
    .index("by_game", ["gameId"])
    .index("by_importKey", ["importKey"]),

  scorePresence: defineTable({
    scoreId: v.id("scores"),
    sessionId: v.string(),
    lastSeenAt: v.number(),
  })
    .index("by_score", ["scoreId"])
    .index("by_score_session", ["scoreId", "sessionId"]),
});
