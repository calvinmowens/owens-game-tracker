import { describe, expect, it } from "vitest";
import { resolveConvexUrl } from "./convexUrl";

describe("resolveConvexUrl", () => {
  it("treats missing/empty as demo mode", () => {
    expect(resolveConvexUrl(undefined)).toEqual({ ok: true, url: null });
    expect(resolveConvexUrl(null)).toEqual({ ok: true, url: null });
    expect(resolveConvexUrl("")).toEqual({ ok: true, url: null });
    expect(resolveConvexUrl("   ")).toEqual({ ok: true, url: null });
  });

  it("rejects the env var name pasted as the value", () => {
    const result = resolveConvexUrl("VITE_CONVEX_URL");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.raw).toBe("VITE_CONVEX_URL");
      expect(result.reason).toMatch(/full Convex deployment URL/i);
    }
  });

  it("rejects host-only values without scheme", () => {
    const result = resolveConvexUrl("flippant-sturgeon-846.convex.cloud");
    expect(result.ok).toBe(false);
  });

  it("accepts a production Convex URL and strips trailing slash", () => {
    expect(
      resolveConvexUrl("https://flippant-sturgeon-846.convex.cloud/"),
    ).toEqual({
      ok: true,
      url: "https://flippant-sturgeon-846.convex.cloud",
    });
  });
});
