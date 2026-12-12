import { FALLBACK_GAME_ART } from "../data/seedGames";

type Props = {
  name: string;
  imageUrl?: string;
  size?: number;
  className?: string;
};

/**
 * Square game art — seeded games use /games/<slug>.png (256×256 pixel art).
 * User-added games without art fall back to the shared pixel placeholder.
 */
export function GameArt({ name, imageUrl, size = 56, className }: Props) {
  const src = imageUrl || FALLBACK_GAME_ART;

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
        imageRendering: "pixelated",
        background: "#111",
        flexShrink: 0,
      }}
      onError={(e) => {
        const el = e.currentTarget;
        if (el.src.endsWith(FALLBACK_GAME_ART)) return;
        el.src = FALLBACK_GAME_ART;
      }}
    />
  );
}
