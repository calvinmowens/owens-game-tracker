/** Default analytics colors: 1st black, 2nd green, then a fixed palette. */
export const DEFAULT_PLAYER_COLORS = [
  "#1a1a1a",
  "#2d6a4f",
  "#1d4ed8",
  "#c1121f",
  "#a4743b",
  "#3d246b",
  "#0f766e",
  "#b45309",
] as const;

/** Bright swatches for the player color picker (independent of seed defaults). */
export const PLAYER_COLOR_SWATCHES = [
  "#d4f542", // chartreuse
  "#1d4ed8", // bright blue (app status / primary)
  "#ff6b00", // orange
  "#ff2d2d", // bright red
  "#22d3ee", // cyan
  "#a855f7", // violet
  "#facc15", // yellow
  "#ec4899", // hot pink
  "#84cc16", // lime
  "#38bdf8", // sky
  "#f97316", // vivid orange
  "#14b8a6", // teal
] as const;

export function defaultPlayerColor(index: number): string {
  const i = ((index % DEFAULT_PLAYER_COLORS.length) + DEFAULT_PLAYER_COLORS.length) %
    DEFAULT_PLAYER_COLORS.length;
  return DEFAULT_PLAYER_COLORS[i]!;
}

/** Resolve a player's chart color with a stable fallback. */
export function resolvePlayerColor(
  color: string | undefined,
  indexFallback = 0,
): string {
  if (color && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color.trim())) {
    return color.trim();
  }
  return defaultPlayerColor(indexFallback);
}

export function normalizeHexColor(raw: string): string | null {
  const v = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    const r = v[1]!;
    const g = v[2]!;
    const b = v[3]!;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(v)) return `#${v.toLowerCase()}`;
  return null;
}
