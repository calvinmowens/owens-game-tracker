import {
  FALLBACK_GAME_GLYPH,
  GAME_ICON_SIZE,
  GAME_ICON_STYLE,
  USE_PIXELATED_ART,
  initialsIcon,
  resolveGameIconDisplay,
} from "../data/artConfig";
import { FALLBACK_GAME_ART, resolveSeedArtUrl } from "../data/seedGames";

type Props = {
  name: string;
  imageUrl?: string;
  accentColor?: string;

  size?: number;
  className?: string;
};

export function GameArt({
  name,
  imageUrl,
  accentColor,
  className,
}: Props) {
  const size = GAME_ICON_SIZE;

  if (GAME_ICON_STYLE !== "cover") {
    const icon =
      GAME_ICON_STYLE === "glyph"
        ? resolveGameIconDisplay(name, imageUrl, accentColor)
        : initialsIcon(name, accentColor);

    if (icon.kind === "initials") {
      const fontSize =
        icon.initials.length >= 3
          ? Math.round(size * 0.32)
          : Math.round(size * 0.4);
      return (
        <div
          role="img"
          aria-label={name}
          className={className}
          style={{
            width: size,
            height: size,
            borderRadius: 10,
            background: icon.bg,
            color: icon.fg,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            fontWeight: 700,
            fontSize,
            letterSpacing: icon.initials.includes("&") ? 0 : "0.02em",
            lineHeight: 1,
            userSelect: "none",
            boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)",
          }}
        >
          {icon.initials}
        </div>
      );
    }

    return (
      <img
        src={icon.src}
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
