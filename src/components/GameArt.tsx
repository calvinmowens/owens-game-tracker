import { USE_PIXELATED_ART } from "../data/artConfig";
import { FALLBACK_GAME_ART, resolveSeedArtUrl } from "../data/seedGames";

type Props = {
  name: string;
  imageUrl?: string;
  size?: number;
  className?: string;
};

/**
 * Square game art — seeded games use official box covers under /games/.
 * Toggle pixelated vs clean crops via USE_PIXELATED_ART in artConfig.ts.
 */
export function GameArt({ name, imageUrl, size = 56, className }: Props) {
  const raw = imageUrl || FALLBACK_GAME_ART;
  const src = resolveSeedArtUrl(raw);

  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        objectFit: "cover",
        borderRadius: 8,
        display: "block",
        imageRendering: USE_PIXELATED_ART ? "pixelated" : "auto",
        background: "#111",
        flexShrink: 0,
      }}
      onError={(e) => {
        const el = e.currentTarget;
        if (el.getAttribute("src") === FALLBACK_GAME_ART) return;
        el.src = FALLBACK_GAME_ART;
      }}
    />
  );
}
