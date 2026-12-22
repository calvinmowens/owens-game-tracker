import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  normalizeComponentScores,
  remapEntryComponentScores,
} from "./componentKeys";
import { mutation, query } from "./_generated/server";
import { computeWinnerIds, sameWinnerIds } from "./winners";

type GameForWinners = {
  components: string[];
  winnerRule: "highest" | "lowest";
  tiebreakerComponent?: string;
};

function entriesForWinners(
  entries: Array<{
    playerId: Id<"players">;
    componentScores: Record<string, number>;
    total: number;
    instantVictory?: string | null;
  }>,
  game: GameForWinners,
) {
  return entries.map((entry) => {
    const componentScores = normalizeComponentScores(
      entry.componentScores,
      game.components,
    );
    return {
      playerId: entry.playerId,
      componentScores,
      instantVictory: entry.instantVictory ?? null,
      total: entry.total,
    };
  });
}

function winnerIdsForGame(
  entries: Parameters<typeof entriesForWinners>[0],
  game: GameForWinners,
): Id<"players">[] {
  return computeWinnerIds(
    entriesForWinners(entries, game),
    game.winnerRule,
    game.tiebreakerComponent,
  );
}

type ScoreDoc = {
  _id: Id<"scores">;
  gameId: Id<"games">;
  playedAt: number;
  startedAt?: number;
  entries: Array<{
    playerId: Id<"players">;
    componentScores: Record<string, number>;
    total: number;
    instantVictory?: string | null;
  }>;
  winnerIds: Id<"players">[];
  notes?: string;
  status?: "in_progress" | "completed";
  importKey?: string;
};

function presentScore(score: ScoreDoc, game: GameForWinners | undefined) {
  if (!game) return score;
  const entries = entriesForWinners(score.entries, game);
  const winnerIds = computeWinnerIds(
    entries,
    game.winnerRule,
    game.tiebreakerComponent,
  );
  return { ...score, entries, winnerIds };
}

/** Newest first: ET calendar date, then startedAt (or playedAt fallback). */
function compareScoresByDatetime(
  a: { _id: Id<"scores">; playedAt: number; startedAt?: number },
  b: { _id: Id<"scores">; playedAt: number; startedAt?: number },
): number {
  const dateA = etCalendarDate(a.playedAt);
  const dateB = etCalendarDate(b.playedAt);
  if (dateA !== dateB) return dateB.localeCompare(dateA);
  const timeA = a.startedAt ?? a.playedAt;
  const timeB = b.startedAt ?? b.playedAt;
  if (timeA !== timeB) return timeB - timeA;
  return String(b._id).localeCompare(String(a._id));
}

function etCalendarDate(ts: number): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(new Date(ts));
  const year = parts.find((p) => p.type === "year")?.value ?? "0000";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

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
    const mapped = scores.map((score) =>
      presentScore(score, byId.get(score.gameId)),
    );
    return mapped.sort(compareScoresByDatetime);
  },
});

export const get = query({
  args: { scoreId: v.id("scores") },
  handler: async (ctx, { scoreId }) => {
    const score = await ctx.db.get(scoreId);
    if (!score) return null;
    const game = await ctx.db.get(score.gameId);
    return presentScore(score, game ?? undefined);
  },
});

export const create = mutation({
  args: {
    gameId: v.id("games"),
    playedAt: v.number(),
    /** Hidden start time; defaults to now when omitted. */
    startedAt: v.optional(v.number()),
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
      startedAt: args.startedAt ?? Date.now(),
      entries,
      winnerIds: winnerIdsForGame(entries, game),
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
    startedAt: v.optional(v.number()),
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
      ...(args.startedAt !== undefined ? { startedAt: args.startedAt } : {}),
      entries,
      winnerIds: winnerIdsForGame(entries, game),
      notes: args.notes,
      status: args.status ?? existing.status ?? "completed",
    });
  },
});

export const remove = mutation({
  args: { scoreId: v.id("scores") },
  handler: async (ctx, { scoreId }) => {
    const presence = await ctx.db
      .query("scorePresence")
      .withIndex("by_score", (q) => q.eq("scoreId", scoreId))
      .collect();
    for (const row of presence) {
      await ctx.db.delete(row._id);
    }
    await ctx.db.delete(scoreId);
  },
});

/**
 * Patch one player's one scoring component from the latest document.
 * Concurrent edits to different cells cannot clobber each other: each
 * mutation re-reads `entries` and writes only that cell (+ recomputed totals).
 */
export const setComponentScore = mutation({
  args: {
    scoreId: v.id("scores"),
    playerId: v.id("players"),
    component: v.string(),
    value: v.number(),
  },
  handler: async (ctx, args) => {
    const score = await ctx.db.get(args.scoreId);
    if (!score) throw new Error("Score not found");
    const game = await ctx.db.get(score.gameId);
    if (!game) throw new Error("Game not found");
    if (!game.components.includes(args.component)) {
      throw new Error(`Unknown component: ${args.component}`);
    }

    const value = Number.isFinite(args.value) ? args.value : 0;
    let found = false;
    const entries = score.entries.map((entry) => {
      if (entry.playerId !== args.playerId) return entry;
      found = true;
      const componentScores = normalizeComponentScores(
        { ...entry.componentScores, [args.component]: value },
        game.components,
      );
      return {
        ...entry,
        componentScores,
        total: sumComponents(componentScores, game.components),
      };
    });
    if (!found) throw new Error("Player is not in this score");

    await ctx.db.patch(args.scoreId, {
      entries,
      winnerIds: winnerIdsForGame(entries, game),
    });
  },
});

/** Set or clear one player's instant-victory label (clears others). */
export const setInstantVictory = mutation({
  args: {
    scoreId: v.id("scores"),
    playerId: v.id("players"),
    label: v.union(v.string(), v.null()),
  },
  handler: async (ctx, args) => {
    const score = await ctx.db.get(args.scoreId);
    if (!score) throw new Error("Score not found");
    const game = await ctx.db.get(score.gameId);
    if (!game) throw new Error("Game not found");
    if (!score.entries.some((e) => e.playerId === args.playerId)) {
      throw new Error("Player is not in this score");
    }

    const entries = score.entries.map((entry) => {
      if (args.label === null) {
        if (entry.playerId !== args.playerId) return entry;
        return { ...entry, instantVictory: null };
      }
      return {
        ...entry,
        instantVictory: entry.playerId === args.playerId ? args.label : null,
      };
    });

    await ctx.db.patch(args.scoreId, {
      entries,
      winnerIds: winnerIdsForGame(entries, game),
    });
  },
});

export const setPlayedAt = mutation({
  args: {
    scoreId: v.id("scores"),
    playedAt: v.number(),
    /**
     * When the play date moves earlier, clients pass midnight ET of that date.
     * Omit to leave startedAt unchanged (same/later date edits).
     */
    startedAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const score = await ctx.db.get(args.scoreId);
    if (!score) throw new Error("Score not found");
    const patch: { playedAt: number; startedAt?: number } = {
      playedAt: args.playedAt,
    };
    if (args.startedAt !== undefined) {
      patch.startedAt = args.startedAt;
    }
    await ctx.db.patch(args.scoreId, patch);
  },
});

export const setStatus = mutation({
  args: {
    scoreId: v.id("scores"),
    status: v.union(v.literal("in_progress"), v.literal("completed")),
  },
  handler: async (ctx, args) => {
    const score = await ctx.db.get(args.scoreId);
    if (!score) throw new Error("Score not found");
    const game = await ctx.db.get(score.gameId);
    if (!game) throw new Error("Game not found");

    const patch: {
      status: typeof args.status;
      winnerIds?: Id<"players">[];
    } = { status: args.status };
    if (args.status === "completed") {
      patch.winnerIds = winnerIdsForGame(score.entries, game);
    }
    await ctx.db.patch(args.scoreId, patch);
  },
});

/**
 * Rewrite stored winnerIds from current entries + game tiebreaker settings.
 * Idempotent; safe to run after deploy or seed:seedAll.
 */
export const recomputeStoredWinners = mutation({
  args: {},
  handler: async (ctx) => {
    const games = await ctx.db.query("games").collect();
    const byId = new Map(games.map((g) => [g._id, g]));
    const scores = await ctx.db.query("scores").collect();
    let patched = 0;
    for (const score of scores) {
      const game = byId.get(score.gameId);
      if (!game) continue;
      const winnerIds = winnerIdsForGame(score.entries, game);
      if (!sameWinnerIds(score.winnerIds, winnerIds)) {
        await ctx.db.patch(score._id, { winnerIds });
        patched += 1;
      }
    }
    return { ok: true, scanned: scores.length, patched };
  },
});

/**
 * Replace the player roster while keeping existing component scores for
 * players who remain. New players start at 0. Reads the latest document so
 * concurrent cell edits that already landed are preserved.
 */
export const setPlayers = mutation({
  args: {
    scoreId: v.id("scores"),
    playerIds: v.array(v.id("players")),
  },
  handler: async (ctx, args) => {
    const score = await ctx.db.get(args.scoreId);
    if (!score) throw new Error("Score not found");
    const game = await ctx.db.get(score.gameId);
    if (!game) throw new Error("Game not found");
    if (args.playerIds.length === 0) {
      throw new Error("At least one player is required");
    }

    const existing = new Map(
      score.entries.map((entry) => [String(entry.playerId), entry]),
    );
    const entries = args.playerIds.map((playerId) => {
      const prev = existing.get(String(playerId));
      if (prev) {
        const componentScores = normalizeComponentScores(
          prev.componentScores,
          game.components,
        );
        return {
          ...prev,
          playerId,
          componentScores,
          total: sumComponents(componentScores, game.components),
        };
      }
      const componentScores = normalizeComponentScores({}, game.components);
      return {
        playerId,
        componentScores,
        instantVictory: null as string | null,
        total: sumComponents(componentScores, game.components),
      };
    });

    await ctx.db.patch(args.scoreId, {
      entries,
      winnerIds: winnerIdsForGame(entries, game),
    });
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
