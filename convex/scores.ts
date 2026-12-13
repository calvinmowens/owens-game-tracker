import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  normalizeComponentScores,
  remapEntryComponentScores,
} from "./componentKeys";
import { mutation, query } from "./_generated/server";

function sumComponents(
  componentScores: Record<string, number>,
  components: string[],
): number {
  const scores = normalizeComponentScores(componentScores, components);
  return components.reduce(
    (sum, name) => sum + (Number(scores[name]) || 0),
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
    const games = await ctx.db.query("games").collect();
    const byId = new Map(games.map((g) => [g._id, g]));
    const mapped = scores.map((score) => {
      const game = byId.get(score.gameId);
      if (!game) return score;
      return {
        ...score,
        entries: score.entries.map((entry) => ({
          ...entry,
          componentScores: normalizeComponentScores(
            entry.componentScores,
            game.components,
          ),
        })),
      };
    });
    return mapped.sort((a, b) => b.playedAt - a.playedAt);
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

    const entries = args.entries.map((entry) => {
      const componentScores = normalizeComponentScores(
        entry.componentScores,
        game.components,
      );
      return {
        playerId: entry.playerId,
        componentScores,
        instantVictory: entry.instantVictory ?? null,
        total: sumComponents(componentScores, game.components),
      };
    });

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

    const entries = args.entries.map((entry) => {
      const componentScores = normalizeComponentScores(
        entry.componentScores,
        game.components,
      );
      return {
        playerId: entry.playerId,
        componentScores,
        instantVictory: entry.instantVictory ?? null,
        total: sumComponents(componentScores, game.components),
      };
    });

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

/**
 * Rewrite stored componentScore keys to the game's current component names.
 * Does not insert, delete, or change importKey / playedAt. Not part of seedAll.
 */
export const remapComponentKeys = mutation({
  args: {},
  handler: async (ctx) => {
    const games = await ctx.db.query("games").collect();
    const byId = new Map(games.map((g) => [g._id, g]));
    const scores = await ctx.db.query("scores").collect();
    let remapped = 0;
    for (const score of scores) {
      const game = byId.get(score.gameId);
      if (!game) continue;
      let changed = false;
      const entries = score.entries.map((entry) => {
        const next = remapEntryComponentScores(
          entry.componentScores,
          game.components,
        );
        const keys = Object.keys(entry.componentScores);
        const nextKeys = Object.keys(next);
        const same =
          keys.length === nextKeys.length &&
          nextKeys.every((k) => entry.componentScores[k] === next[k]);
        if (!same) changed = true;
        return { ...entry, componentScores: next };
      });
      if (changed) {
        await ctx.db.patch(score._id, { entries });
        remapped += 1;
      }
    }
    return { ok: true, scanned: scores.length, remapped };
  },
});
