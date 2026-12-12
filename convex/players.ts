import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => ctx.db.query("players").collect(),
});

export const create = mutation({
  args: {
    name: v.string(),
    photoUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => ctx.db.insert("players", args),
});

export const update = mutation({
  args: {
    playerId: v.id("players"),
    name: v.optional(v.string()),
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
    const url = await ctx.storage.getUrl(storageId);
    await ctx.db.patch(playerId, {
      photoStorageId: storageId,
      photoUrl: url ?? undefined,
    });
  },
});
