/**
 * Resolve VITE_CONVEX_URL safely for both Vite builds and runtime.
 * Returns null when unset/empty (demo/localStorage mode).
 * Returns { ok:false } when set but not a usable absolute http(s) URL —
 * that used to crash ConvexReactClient and blank the whole page.
 */
export type ConvexUrlResult =
  | { ok: true; url: string }
  | { ok: false; raw: string; reason: string }
  | { ok: true; url: null };

export function resolveConvexUrl(raw?: unknown): ConvexUrlResult {
  // Omit arg → read Vite env. Passing undefined/null explicitly means unset
  // (default params would replace undefined with the env and break tests).
  const value = arguments.length === 0 ? import.meta.env.VITE_CONVEX_URL : raw;

  if (value === undefined || value === null) {
    return { ok: true, url: null };
  }
  if (typeof value !== "string") {
    return {
      ok: false,
      raw: String(value),
      reason: `Expected a string URL, got ${typeof value}.`,
    };
  }

  const trimmed = value.trim();
  if (trimmed === "") {
    return { ok: true, url: null };
  }

  // Common Vercel mistake: paste the variable *name* into the value field.
  if (
    trimmed === "VITE_CONVEX_URL" ||
    trimmed === "CONVEX_URL" ||
    !trimmed.includes("://")
  ) {
    return {
      ok: false,
      raw: trimmed,
      reason:
        "Value must be a full Convex deployment URL like https://your-deployment.convex.cloud (not the env var name, and not missing https://).",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      raw: trimmed,
      reason: "Could not parse as a URL.",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      raw: trimmed,
      reason: "URL must start with https:// (or http:// for local).",
    };
  }

  return { ok: true, url: trimmed.replace(/\/$/, "") };
}
