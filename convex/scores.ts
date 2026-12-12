import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";

function sumComponents(
  componentScores: Record<string, number>,
  components: string[],
): number {
  return components.reduce(
    (sum, name) => sum + (Number(componentScores[name]) || 0),
    0,
  );
}

function winners(
  entries: Array<{
    playerId: Id<"players">;
    total: number;
    instantVictory?: string | null;
  }>,
  rule: "highest" | "lowest",
): Id<"players">[] {
  if (entries.length === 0) return [];
  const instant = entries.filter(
    (e) => typeof e.instantVictory === "string" && e.instantVictory.length > 0,
  );
  if (instant.length > 0) return instant.map((e) => e.playerId);

  const target =
    rule === "lowest"
      ? Math.min(...entries.map((e) => e.total))
      : Math.max(...entries.map((e) => e.total));
  return entries.filter((e) => e.total === target).map((e) => e.playerId);
}

const entryValidator = v.object({
  playerId: v.id("players"),
  componentScores: v.record(v.string(), v.number()),
  instantVictory: v.optional(v.union(v.string(), v.null())),
});

const statusValidator = v.optional(
  v.union(v.literal("in_progress"), v.literal("completed")),
);

export const list = query({
  args: {},
  handler: async (ctx) => {
    const scores = await ctx.db
      .query("scores")
      .withIndex("by_playedAt")
      .collect();
    return scores.sort((a, b) => b.playedAt - a.playedAt);
  },
});

export const get = query({
  args: { scoreId: v.id("scores") },
  handler: async (ctx, { scoreId }) => ctx.db.get(scoreId),
});

export const create = mutation({
  args: {
    gameId: v.id("games"),
    playedAt: v.number(),
    entries: v.array(entryValidator),
    notes: v.optional(v.string()),
    status: statusValidator,
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Game not found");

    const entries = args.entries.map((entry) => ({
      playerId: entry.playerId,
      componentScores: entry.componentScores,
      instantVictory: entry.instantVictory ?? null,
      total: sumComponents(entry.componentScores, game.components),
    }));

    return await ctx.db.insert("scores", {
      gameId: args.gameId,
      playedAt: args.playedAt,
      entries,
      winnerIds: winners(entries, game.winnerRule),
      notes: args.notes,
      status: args.status ?? "completed",
    });
  },
});

export const update = mutation({
  args: {
    scoreId: v.id("scores"),
    gameId: v.id("games"),
    playedAt: v.number(),
    entries: v.array(entryValidator),
    notes: v.optional(v.string()),
    status: statusValidator,
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.scoreId);
    if (!existing) throw new Error("Score not found");
    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Game not found");

    const entries = args.entries.map((entry) => ({
      playerId: entry.playerId,
      componentScores: entry.componentScores,
      instantVictory: entry.instantVictory ?? null,
      total: sumComponents(entry.componentScores, game.components),
    }));

    await ctx.db.patch(args.scoreId, {
      gameId: args.gameId,
      playedAt: args.playedAt,
      entries,
      winnerIds: winners(entries, game.winnerRule),
      notes: args.notes,
      status: args.status ?? existing.status ?? "completed",
    });
  },
});

export const remove = mutation({
  args: { scoreId: v.id("scores") },
  handler: async (ctx, { scoreId }) => {
    await ctx.db.delete(scoreId);
  },
});
