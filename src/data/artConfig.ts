/**
 * How game icons render in the UI.
 * - `initials` — rounded square with initials + accent color (default)
 * - `cover` — official box art under /public/games/ (pixelated or original crop)
 */
export type GameIconStyle = "initials" | "cover";

export const GAME_ICON_STYLE: GameIconStyle = "initials";

/** Shared square size for Log, Manage games, History, etc. */
export const GAME_ICON_SIZE = 56;

/**
 * When GAME_ICON_STYLE === 'cover', flip between pixelated assets
 * (`/games/*.png`) and clean crops (`/games/original/*.png`).
 */
export const USE_PIXELATED_ART = true;

export function resolveGameArtPath(slugOrUrl: string): string {
  if (
    slugOrUrl.startsWith("/games/") &&
    !slugOrUrl.startsWith("/games/original/")
  ) {
    if (USE_PIXELATED_ART) return slugOrUrl;
    const file = slugOrUrl.slice("/games/".length);
    if (file === "fallback.png") return slugOrUrl;
    return `/games/original/${file}`;
  }
  return slugOrUrl;
}

/** Explicit initials for seeded titles (2–3 chars). */
const INITIAL_OVERRIDES: Record<string, string> = {
  "7 Wonders Duel": "7WD",
  "Hand & Foot": "H&F",
  "Ticket to Ride": "TTR",
  "Lost Cities": "LC",
  "Fruit Boss": "FB",
  "Desperate Oasis": "DO",
  "Five Crowns": "5C",
  Carcassonne: "CAR",
  Catan: "CAT",
  Doomlings: "DML",
  Jaipur: "JAI",
};

/**
 * Initials for a game name — 2–3 characters.
 * Keeps digits and `&`; skips of/the/a/an.
 */
export function gameInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "?";
  if (INITIAL_OVERRIDES[cleaned]) return INITIAL_OVERRIDES[cleaned];

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    const word = parts[0].replace(/[^a-zA-Z0-9]/g, "");
    return (word.slice(0, 3) || "?").toUpperCase();
  }

  let out = "";
  for (const part of parts) {
    if (/^(of|the|a|an)$/i.test(part)) continue;
    if (part === "&" || part === "+") {
      if (out.length < 3) out += "&";
      continue;
    }
    if (out.length >= 3) break;
    const ch = part.match(/[a-zA-Z0-9]/);
    if (ch) out += ch[0].toUpperCase();
  }

  if (out.length < 2) {
    const compact = cleaned.replace(/[^a-zA-Z0-9]/g, "");
    out = compact.slice(0, 3).toUpperCase();
  }
  return out.slice(0, 3) || "?";
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function relativeLuminance(hex: string): number {
  const raw = hex.replace("#", "");
  const n =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  const lin = (c: number) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Readable text color for a solid background hex. */
export function contrastTextColor(bgHex: string): "#111111" | "#ffffff" {
  try {
    return relativeLuminance(bgHex) > 0.55 ? "#111111" : "#ffffff";
  } catch {
    return "#ffffff";
  }
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  const raw = hex.replace("#", "").trim();
  const n =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(n)) return null;
  return {
    r: parseInt(n.slice(0, 2), 16),
    g: parseInt(n.slice(2, 4), 16),
    b: parseInt(n.slice(4, 6), 16),
  };
}

function toHex(r: number, g: number, b: number): string {
  const h = (c: number) =>
    Math.max(0, Math.min(255, Math.round(c)))
      .toString(16)
      .padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

/**
 * Ink color for text on a light page: keep the player color, but darken
 * very light swatches (chartreuse/yellow) until contrast is readable.
 */
export function readableInkColor(hex: string, maxLuminance = 0.42): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  let { r, g, b } = rgb;
  let guard = 0;
  while (relativeLuminance(toHex(r, g, b)) > maxLuminance && guard < 24) {
    r *= 0.88;
    g *= 0.88;
    b *= 0.88;
    guard += 1;
  }
  return toHex(r, g, b);
}

/**
 * Deterministic accent for user-added games (no stored color).
 * Hue from name hash; keeps saturation/lightness in a punchy range.
 */
export function colorFromName(name: string): string {
  const h = hashString(name.trim().toLowerCase()) % 360;
  const s = 62 + (hashString(name + ":s") % 18); // 62–79
  const l = 38 + (hashString(name + ":l") % 14); // 38–51
  return hslToHex(h, s, l);
}

function hslToHex(h: number, s: number, l: number): string {
  const ss = s / 100;
  const ll = l / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

/**
 * Dominant/accent colors sampled from /public/games/original/*.png
 * (saturated-favoring pick). Used when GAME_ICON_STYLE === 'initials'.
 */
export const SEED_GAME_COLORS: Record<
  string,
  { accentColor: string; textColor: string }
> = {
  "7 Wonders Duel": { accentColor: "#3c746b", textColor: "#ffffff" },
  Carcassonne: { accentColor: "#85a23c", textColor: "#ffffff" },
  Catan: { accentColor: "#b71f2e", textColor: "#ffffff" },
  "Desperate Oasis": { accentColor: "#dd4402", textColor: "#ffffff" },
  Doomlings: { accentColor: "#9d0e1b", textColor: "#ffffff" },
  "Five Crowns": { accentColor: "#1e3a8a", textColor: "#ffffff" },
  "Fruit Boss": { accentColor: "#018d02", textColor: "#ffffff" },
  "Hand & Foot": { accentColor: "#2a4d75", textColor: "#ffffff" },
  Jaipur: { accentColor: "#c45a12", textColor: "#ffffff" },
  "Lost Cities": { accentColor: "#a4743b", textColor: "#ffffff" },
  "Ticket to Ride": { accentColor: "#3d246b", textColor: "#ffffff" },
};

export function resolveGameAccent(
  name: string,
  accentColor?: string,
): { bg: string; fg: string } {
  if (accentColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(accentColor)) {
    return { bg: accentColor, fg: contrastTextColor(accentColor) };
  }
  const seeded = SEED_GAME_COLORS[name];
  if (seeded) {
    return { bg: seeded.accentColor, fg: seeded.textColor };
  }
  const bg = colorFromName(name);
  return { bg, fg: contrastTextColor(bg) };
}
