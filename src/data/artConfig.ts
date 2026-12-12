/**
 * Flip this to switch Log art between pixelated covers (default) and
 * clean 256×256 crops of the official box art under /games/original/.
 */
export const USE_PIXELATED_ART = true;

export function resolveGameArtPath(slugOrUrl: string): string {
  // Absolute paths already include /games/… — rewrite for original mode.
  if (slugOrUrl.startsWith("/games/") && !slugOrUrl.startsWith("/games/original/")) {
    if (USE_PIXELATED_ART) return slugOrUrl;
    const file = slugOrUrl.slice("/games/".length);
    if (file === "fallback.png") return slugOrUrl;
    return `/games/original/${file}`;
  }
  return slugOrUrl;
}
