import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const games = await ctx.db.query("games").collect();
    return games.sort((a, b) => a.name.localeCompare(b.name));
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
    tiebreakerComponent: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    accentColor: v.optional(v.string()),
    avgPlayMinutes: v.optional(v.number()),
    instantVictories: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const { tiebreakerComponent, ...rest } = args;
    return await ctx.db.insert("games", {
      ...rest,
      ...(tiebreakerComponent ? { tiebreakerComponent } : {}),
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
    winnerRule: v.optional(
      v.union(v.literal("highest"), v.literal("lowest")),
    ),
    tiebreakerComponent: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    accentColor: v.optional(v.string()),
    avgPlayMinutes: v.optional(v.number()),
    instantVictories: v.optional(v.array(v.string())),
  },
  handler: async (ctx, { gameId, ...patch }) => {
    const existing = await ctx.db.get(gameId);
    if (!existing) throw new Error("Game not found");
    const unsetTiebreaker = patch.tiebreakerComponent === null;
    const cleaned = Object.fromEntries(
      Object.entries(patch).filter(
        ([, value]) => value !== undefined && value !== null,
      ),
    ) as Record<string, unknown>;
    if (unsetTiebreaker) {
      cleaned.tiebreakerComponent = undefined;
    }
    await ctx.db.patch(gameId, cleaned);
  },
});

export const remove = mutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    const related = await ctx.db
      .query("scores")
      .withIndex("by_game", (q) => q.eq("gameId", gameId))
      .collect();
    for (const score of related) {
      await ctx.db.delete(score._id);
    }
    await ctx.db.delete(gameId);
  },
});
