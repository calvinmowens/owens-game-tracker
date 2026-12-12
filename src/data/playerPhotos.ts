/** Static avatar paths for default household players. */
export const DEFAULT_PLAYER_PHOTOS: Record<string, string> = {
  Calvin: "/players/calvin.jpg",
  Jenna: "/players/jenna.jpg",
};

export const COUPLE_PHOTO = "/players/couple.jpg";

/** Prefer stored photoUrl; fall back to name-mapped defaults (no reseed required). */
export function resolvePlayerPhoto(
  name: string,
  photoUrl?: string,
): string | undefined {
  if (photoUrl) return photoUrl;
  return DEFAULT_PLAYER_PHOTOS[name];
}
