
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

export const PLAYER_COLOR_SWATCHES = [
  "#d4f542",
  "#1d4ed8",
  "#ff6b00",
  "#ff2d2d",
  "#22d3ee",
  "#a855f7",
  "#facc15",
  "#ec4899",
  "#84cc16",
  "#38bdf8",
  "#f97316",
  "#14b8a6",
] as const;

export function defaultPlayerColor(index: number): string {
  const i = ((index % DEFAULT_PLAYER_COLORS.length) + DEFAULT_PLAYER_COLORS.length) %
    DEFAULT_PLAYER_COLORS.length;
  return DEFAULT_PLAYER_COLORS[i]!;
}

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
