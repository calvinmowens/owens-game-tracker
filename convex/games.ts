import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const games = await ctx.db.query("games").collect();
    games.sort((a, b) => a.name.localeCompare(b.name));
    return Promise.all(
      games.map(async (g) => {
        let imageUrl = g.imageUrl;
        if (g.imageStorageId) {
          imageUrl = (await ctx.storage.getUrl(g.imageStorageId)) ?? imageUrl;
        }
        return { ...g, imageUrl };
      }),
    );
  },
});

export const get = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => ctx.db.get(gameId),
});

export const create = mutation({
  args: {
    name: v.string(),
    components: v.array(v.string()),
    minPlayers: v.number(),
    maxPlayers: v.number(),
    winnerRule: v.union(v.literal("highest"), v.literal("lowest")),
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    accentColor: v.optional(v.string()),
    avgPlayMinutes: v.optional(v.number()),
    instantVictories: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("games", args);
  },
});

export const update = mutation({
  args: {
    gameId: v.id("games"),
    name: v.optional(v.string()),
    components: v.optional(v.array(v.string())),
    minPlayers: v.optional(v.number()),
    maxPlayers: v.optional(v.number()),
    winnerRule: v.optional(
      v.union(v.literal("highest"), v.literal("lowest")),
    ),
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    accentColor: v.optional(v.string()),
    avgPlayMinutes: v.optional(v.number()),
    instantVictories: v.optional(v.array(v.string())),
  },
  handler: async (ctx, { gameId, ...patch }) => {
    const existing = await ctx.db.get(gameId);
    if (!existing) throw new Error("Game not found");
    const cleaned = Object.fromEntries(
      Object.entries(patch).filter(
        ([, value]) => value !== undefined && value !== null,
      ),
    );
    await ctx.db.patch(gameId, cleaned);
  },
});

export const remove = mutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    const existing = await ctx.db.get(gameId);
    const related = await ctx.db
      .query("scores")
      .withIndex("by_game", (q) => q.eq("gameId", gameId))
      .collect();
    for (const score of related) {
      const presence = await ctx.db
        .query("scorePresence")
        .withIndex("by_score", (q) => q.eq("scoreId", score._id))
        .collect();
      for (const row of presence) {
        await ctx.db.delete(row._id);
      }
      await ctx.db.delete(score._id);
    }
    if (existing?.imageStorageId) {
      try {
        await ctx.storage.delete(existing.imageStorageId);
      } catch {

      }
    }
    await ctx.db.delete(gameId);
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => ctx.storage.generateUploadUrl(),
});

export const setImageFromStorage = mutation({
  args: {
    gameId: v.id("games"),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, { gameId, storageId }) => {
    const existing = await ctx.db.get(gameId);
    if (!existing) throw new Error("Game not found");
    const url = await ctx.storage.getUrl(storageId);
    if (existing.imageStorageId && existing.imageStorageId !== storageId) {
      try {
        await ctx.storage.delete(existing.imageStorageId);
      } catch {

      }
    }
    await ctx.db.patch(gameId, {
      imageStorageId: storageId,
      imageUrl: url ?? undefined,
    });
  },
});
