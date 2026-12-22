
export const DEFAULT_PLAYER_PHOTOS: Record<string, string> = {
  Calvin: "/players/calvin.jpg",
  Jenna: "/players/jenna.jpg",
};

export const COUPLE_PHOTO = "/players/couple.jpg";

export function resolvePlayerPhoto(
  name: string,
  photoUrl?: string,
): string | undefined {
  if (photoUrl) return photoUrl;
  return DEFAULT_PLAYER_PHOTOS[name];
}
