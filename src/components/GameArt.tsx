import {
  FALLBACK_GAME_GLYPH,
  GAME_ICON_SIZE,
  GAME_ICON_STYLE,
  SEED_GAME_GLYPHS,
  USE_PIXELATED_ART,
  gameGlyphPath,
  gameInitials,
  resolveGameAccent,
} from "../data/artConfig";
import { FALLBACK_GAME_ART, resolveSeedArtUrl } from "../data/seedGames";

type Props = {
  name: string;
  imageUrl?: string;
  accentColor?: string;
  /** Ignored for list consistency — always GAME_ICON_SIZE. Kept for call-site compat. */
  size?: number;
  className?: string;
};

/**
 * Square game art. Default: custom glyph PNGs under /games/icons/.
 * Flip GAME_ICON_STYLE to 'initials' or 'cover' for the older looks.
 */
export function GameArt({
  name,
  imageUrl,
  accentColor,
  className,
}: Props) {
  const size = GAME_ICON_SIZE;

  if (GAME_ICON_STYLE === "initials") {
    const { bg, fg } = resolveGameAccent(name, accentColor);
    const initials = gameInitials(name);
    const fontSize =
      initials.length >= 3 ? Math.round(size * 0.32) : Math.round(size * 0.4);

    return (
      <div
        role="img"
        aria-label={name}
        className={className}
        style={{
          width: size,
          height: size,
          borderRadius: 10,
          background: bg,
          color: fg,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          fontWeight: 700,
          fontSize,
          letterSpacing: initials.includes("&") ? 0 : "0.02em",
          lineHeight: 1,
          userSelect: "none",
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)",
        }}
      >
        {initials}
      </div>
    );
  }

  if (GAME_ICON_STYLE === "glyph") {
    const hasSeedGlyph = SEED_GAME_GLYPHS.has(name);
    if (!hasSeedGlyph && !imageUrl?.startsWith("/games/icons/")) {
      const { bg, fg } = resolveGameAccent(name, accentColor);
      const initials = gameInitials(name);
      const fontSize =
        initials.length >= 3 ? Math.round(size * 0.32) : Math.round(size * 0.4);
      return (
        <div
          role="img"
          aria-label={name}
          className={className}
          style={{
            width: size,
            height: size,
            borderRadius: 10,
            background: bg,
            color: fg,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            fontWeight: 700,
            fontSize,
            letterSpacing: initials.includes("&") ? 0 : "0.02em",
            lineHeight: 1,
            userSelect: "none",
            boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)",
          }}
        >
          {initials}
        </div>
      );
    }

    const src = hasSeedGlyph
      ? gameGlyphPath(name)
      : imageUrl!.startsWith("/games/icons/")
        ? imageUrl!
        : FALLBACK_GAME_GLYPH;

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
          borderRadius: 10,
          display: "block",
          flexShrink: 0,
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)",
        }}
        onError={(e) => {
          const el = e.currentTarget;
          if (el.getAttribute("src") === FALLBACK_GAME_GLYPH) return;
          el.src = FALLBACK_GAME_GLYPH;
        }}
      />
    );
  }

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
        borderRadius: 10,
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
