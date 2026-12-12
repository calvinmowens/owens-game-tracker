import type { CSSProperties } from "react";

const COLORS: Record<string, string> = {
  Calvin: "#111111",
  Jenna: "#2d6a4f",
};

type Props = {
  name: string;
  photoUrl?: string;
  size?: number;
};

export function PlayerAvatar({ name, photoUrl, size = 36 }: Props) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
          display: "block",
        }}
      />
    );
  }

  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: "50%",
    background: COLORS[name] ?? "#444",
    color: "#fff",
    display: "grid",
    placeItems: "center",
    fontWeight: 700,
    fontSize: Math.max(11, size * 0.4),
    flexShrink: 0,
  };

  return (
    <div style={style} aria-hidden>
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
