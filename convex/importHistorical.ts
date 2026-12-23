import { v } from "convex/values";
import {
  normalizeComponentScores,
  sumComponentScores,
} from "./componentKeys";
import { mutation } from "./_generated/server";
import { computeWinnerIds } from "./winners";

const entryValidator = v.object({
  playerName: v.string(),
  componentScores: v.record(v.string(), v.number()),
  instantVictory: v.optional(v.union(v.string(), v.null())),
});

const gameValidator = v.object({
  importKey: v.string(),
  playedAt: v.number(),
  notes: v.optional(v.string()),
  entries: v.array(entryValidator),
});

export const importBatch = mutation({
  args: {
    gameName: v.string(),

    allowProvisionalDates: v.optional(v.boolean()),
    games: v.array(gameValidator),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db
      .query("games")
      .withIndex("by_name", (q) => q.eq("name", args.gameName))
      .unique();
    if (!game) {
      throw new Error(
        `Game not found: ${args.gameName}. Run seed:seedAll first.`,
      );
    }

    const players = await ctx.db.query("players").collect();
    const byName = new Map(players.map((p) => [p.name, p]));

    let inserted = 0;
    let skipped = 0;
    const missingPlayers = new Set<string>();

    for (const item of args.games) {
      const existing = await ctx.db
        .query("scores")
        .withIndex("by_importKey", (q) => q.eq("importKey", item.importKey))
        .unique();
      if (existing) {
        skipped += 1;
        continue;
      }

      const entries = [];
      for (const entry of item.entries) {
        const player = byName.get(entry.playerName);
        if (!player) {
          missingPlayers.add(entry.playerName);
          continue;
        }
        const componentScores = normalizeComponentScores(
          entry.componentScores,
          game.components,
        );
        entries.push({
          playerId: player._id,
          componentScores,
          instantVictory: entry.instantVictory ?? null,
          total: sumComponentScores(componentScores, game.components),
        });
      }

      if (entries.length !== item.entries.length) {
        throw new Error(
          `Missing players for ${item.importKey}: ${[...missingPlayers].join(", ")}`,
        );
      }

      await ctx.db.insert("scores", {
        gameId: game._id,
        playedAt: item.playedAt,
        entries,
        winnerIds: computeWinnerIds(
          entries,
          game.winnerRule,
          game.tiebreakerComponents,
        ),
        notes: item.notes,
        status: "completed",
        importKey: item.importKey,
      });
      inserted += 1;
    }

    return {
      ok: true,
      gameName: args.gameName,
      inserted,
      skipped,
      total: args.games.length,
    };
  },
});

export const removeByImportPrefix = mutation({
  args: { prefix: v.string() },
  handler: async (ctx, { prefix }) => {
    if (!prefix.includes(":")) {
      throw new Error('prefix must look like "jaipur-1:"');
    }
    const scores = await ctx.db.query("scores").collect();
    let removed = 0;
    for (const score of scores) {
      if (score.importKey && score.importKey.startsWith(prefix)) {
        await ctx.db.delete(score._id);
        removed += 1;
      }
    }
    return { ok: true, prefix, removed };
  },
});
