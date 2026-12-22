import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const PRESENCE_HEARTBEAT_MS = 12_000;

export const PRESENCE_STALE_MS = 30_000;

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
