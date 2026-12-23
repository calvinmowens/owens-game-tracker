import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { computeWinnerIds, normalizeTiebreakerComponents } from "./winners";

const winnerRuleValidator = v.union(v.literal("highest"), v.literal("lowest"));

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
    winnerRule: winnerRuleValidator,
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    accentColor: v.optional(v.string()),
    avgPlayMinutes: v.optional(v.number()),
    instantVictories: v.optional(v.array(v.string())),
    tiebreakerComponents: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const components = args.components.map((c) => c.trim()).filter(Boolean);
    return await ctx.db.insert("games", {
      ...args,
      components,
      tiebreakerComponents: normalizeTiebreakerComponents(
        components,
        args.tiebreakerComponents,
      ),
    });
  },
});

export const update = mutation({
  args: {
    gameId: v.id("games"),
    name: v.optional(v.string()),
    components: v.optional(v.array(v.string())),
    minPlayers: v.optional(v.number()),
    maxPlayers: v.optional(v.number()),
    winnerRule: v.optional(winnerRuleValidator),
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    accentColor: v.optional(v.string()),
    avgPlayMinutes: v.optional(v.number()),
    instantVictories: v.optional(v.array(v.string())),
    tiebreakerComponents: v.optional(v.array(v.string())),
  },
  handler: async (ctx, { gameId, ...patch }) => {
    const existing = await ctx.db.get(gameId);
    if (!existing) throw new Error("Game not found");
    const cleaned = Object.fromEntries(
      Object.entries(patch).filter(
        ([, value]) => value !== undefined && value !== null,
      ),
    ) as typeof patch;
    const components = (cleaned.components ?? existing.components)
      .map((c) => c.trim())
      .filter(Boolean);
    if (cleaned.components) cleaned.components = components;
    if (
      cleaned.tiebreakerComponents !== undefined ||
      cleaned.components !== undefined
    ) {
      cleaned.tiebreakerComponents = normalizeTiebreakerComponents(
        components,
        cleaned.tiebreakerComponents ?? existing.tiebreakerComponents,
      );
    }
    await ctx.db.patch(gameId, cleaned);

    const next = await ctx.db.get(gameId);
    if (!next) return;
    const scores = await ctx.db
      .query("scores")
      .withIndex("by_game", (q) => q.eq("gameId", gameId))
      .collect();
    for (const score of scores) {
      const winnerIds = computeWinnerIds(
        score.entries,
        next.winnerRule,
        next.tiebreakerComponents,
      );
      if (
        winnerIds.length !== score.winnerIds.length ||
        winnerIds.some((id, i) => id !== score.winnerIds[i])
      ) {
        await ctx.db.patch(score._id, { winnerIds });
      }
    }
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
