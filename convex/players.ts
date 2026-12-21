import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { sortPlayersByDisplayOrder } from "./playerOrder";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const players = await ctx.db.query("players").collect();
    const ordered = sortPlayersByDisplayOrder(players);
    return Promise.all(
      ordered.map(async (p) => {
        let photoUrl = p.photoUrl;
        if (p.photoStorageId) {
          photoUrl =
            (await ctx.storage.getUrl(p.photoStorageId)) ?? photoUrl;
        }
        return { ...p, photoUrl };
      }),
    );
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    color: v.optional(v.string()),
    photoUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => ctx.db.insert("players", args),
});

export const update = mutation({
  args: {
    playerId: v.id("players"),
    name: v.optional(v.string()),
    color: v.optional(v.string()),
    photoUrl: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, { playerId, ...patch }) => {
    const existing = await ctx.db.get(playerId);
    if (!existing) throw new Error("Player not found");
    const cleaned = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined),
    );
    await ctx.db.patch(playerId, cleaned);
  },
});

/**
 * Push client-held colors to the backend (idempotent).
 * Used after schema deploy to migrate local overlays / fill missing colors.
 */
export const syncColors = mutation({
  args: {
    entries: v.array(
      v.object({
        playerId: v.id("players"),
        color: v.string(),
      }),
    ),
  },
  handler: async (ctx, { entries }) => {
    let updated = 0;
    for (const { playerId, color } of entries) {
      const existing = await ctx.db.get(playerId);
      if (!existing) continue;
      if (existing.color === color) continue;
      // Don't clobber a different server-chosen color with an older overlay
      // unless the server has no color yet.
      if (existing.color) continue;
      await ctx.db.patch(playerId, { color });
      updated += 1;
    }
    return { updated };
  },
});

export const remove = mutation({
  args: { playerId: v.id("players") },
  handler: async (ctx, { playerId }) => {
    const existing = await ctx.db.get(playerId);
    if (!existing) throw new Error("Player not found");
    if (existing.photoStorageId) {
      try {
        await ctx.storage.delete(existing.photoStorageId);
      } catch {
        // ignore missing blob
      }
    }
    await ctx.db.delete(playerId);
  },
});

/** Generate a short-lived upload URL for player photos (Convex file storage). */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => ctx.storage.generateUploadUrl(),
});

export const setPhotoFromStorage = mutation({
  args: {
    playerId: v.id("players"),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, { playerId, storageId }) => {
    const existing = await ctx.db.get(playerId);
    if (!existing) throw new Error("Player not found");
    const url = await ctx.storage.getUrl(storageId);
    if (existing.photoStorageId && existing.photoStorageId !== storageId) {
      try {
        await ctx.storage.delete(existing.photoStorageId);
      } catch {
        // ignore
      }
    }
    await ctx.db.patch(playerId, {
      photoStorageId: storageId,
      photoUrl: url ?? undefined,
    });
  },
});
