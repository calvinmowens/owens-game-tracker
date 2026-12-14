import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Clients heartbeat about this often. */
export const PRESENCE_HEARTBEAT_MS = 12_000;
/** Sessions older than this are inactive (and pruned opportunistically). */
export const PRESENCE_STALE_MS = 30_000;

/**
 * Upsert this device's presence for a score. Only touches `scorePresence`.
 * Also drops stale rows for the same score so the table stays small.
 */
export const heartbeat = mutation({
  args: {
    scoreId: v.id("scores"),
    sessionId: v.string(),
  },
  handler: async (ctx, { scoreId, sessionId }) => {
    if (!sessionId || sessionId.length > 128) {
      throw new Error("Invalid sessionId");
    }
    const now = Date.now();
    const existing = await ctx.db
      .query("scorePresence")
      .withIndex("by_score_session", (q) =>
        q.eq("scoreId", scoreId).eq("sessionId", sessionId),
      )
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { lastSeenAt: now });
    } else {
      await ctx.db.insert("scorePresence", {
        scoreId,
        sessionId,
        lastSeenAt: now,
      });
    }

    const siblings = await ctx.db
      .query("scorePresence")
      .withIndex("by_score", (q) => q.eq("scoreId", scoreId))
      .collect();
    for (const row of siblings) {
      if (row.sessionId === sessionId) continue;
      if (now - row.lastSeenAt >= PRESENCE_STALE_MS) {
        await ctx.db.delete(row._id);
      }
    }
  },
});

/** Remove this device from the score screen (best-effort on unmount). */
export const leave = mutation({
  args: {
    scoreId: v.id("scores"),
    sessionId: v.string(),
  },
  handler: async (ctx, { scoreId, sessionId }) => {
    const existing = await ctx.db
      .query("scorePresence")
      .withIndex("by_score_session", (q) =>
        q.eq("scoreId", scoreId).eq("sessionId", sessionId),
      )
      .unique();
    if (existing) await ctx.db.delete(existing._id);
  },
});

/**
 * Active session ids for a score (heartbeat within PRESENCE_STALE_MS).
 * Reactive: only this query refires when presence rows change — not scores.*.
 */
export const listActive = query({
  args: {
    scoreId: v.id("scores"),
  },
  handler: async (ctx, { scoreId }) => {
    const now = Date.now();
    const rows = await ctx.db
      .query("scorePresence")
      .withIndex("by_score", (q) => q.eq("scoreId", scoreId))
      .collect();
    return rows
      .filter((row) => now - row.lastSeenAt < PRESENCE_STALE_MS)
      .map((row) => ({
        sessionId: row.sessionId,
        lastSeenAt: row.lastSeenAt,
      }));
  },
});
