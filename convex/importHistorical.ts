import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { normalizeComponentScores } from "./componentKeys";
import { mutation } from "./_generated/server";

/**
 * One-off historical score importer — separate from seed:seedAll.
 *
 * Idempotent via `importKey` on each score. Reruns skip keys that already
 * exist. Never deletes or rewrites existing non-matching scores.
 *
 * Run (after deploy):
 *   npx convex run importHistorical:importBatch --prod < scripts/historical/hand-and-foot.args.json
 *
 * Or use scripts/historical/run-import.mjs which builds the args payload.
 */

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

export const importBatch = mutation({
  args: {
    gameName: v.string(),
    /** When true, refuse to insert if any game.dateProvisional would apply — client should omit. */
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
          total: sumComponents(componentScores, game.components),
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
        winnerIds: winners(entries, game.winnerRule),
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

/**
 * Delete scores whose importKey starts with `prefix` (e.g. "jaipur-1:").
 * For correcting a historical batch. Never called from seed:seedAll.
 */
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
