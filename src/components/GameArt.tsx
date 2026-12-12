import type { CSSProperties } from "react";

const PALETTE: Record<string, { bg: string; fg: string; mark: string }> = {
  "Hand & Foot": { bg: "#111", fg: "#fff", mark: "HF" },
  "7 Wonders Duel": { bg: "#1b263b", fg: "#e0e1dd", mark: "7W" },
  Scrabble: { bg: "#264653", fg: "#fff", mark: "SC" },
  Yahtzee: { bg: "#000", fg: "#fff", mark: "YZ" },
  Rummy: { bg: "#2b2d42", fg: "#edf2f4", mark: "RM" },
  Catan: { bg: "#3d405b", fg: "#f4f1de", mark: "CT" },
  "Ticket to Ride": { bg: "#1d3557", fg: "#f1faee", mark: "TR" },
  Cribbage: { bg: "#212529", fg: "#f8f9fa", mark: "CB" },
  Qwirkle: { bg: "#343a40", fg: "#fff", mark: "QW" },
  Carcassonne: { bg: "#495057", fg: "#f8f9fa", mark: "CC" },
};

function fallback(name: string) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return { bg: "#222", fg: "#fff", mark: initials || "?" };
}

type Props = {
  name: string;
  imageUrl?: string;
  size?: number;
  className?: string;
};

/** Simple monogram tile — swap for real box art via imageUrl when available. */
export function GameArt({ name, imageUrl, size = 56, className }: Props) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        width={size}
        height={size}
        className={className}
        style={{
          width: size,
          height: size,
          objectFit: "cover",
          borderRadius: 8,
          display: "block",
        }}
      />
    );
  }

  const style = PALETTE[name] ?? fallback(name);
  const css: CSSProperties = {
    width: size,
    height: size,
    borderRadius: 8,
    background: style.bg,
    color: style.fg,
    display: "grid",
    placeItems: "center",
    fontWeight: 700,
    fontSize: Math.max(12, size * 0.28),
    letterSpacing: "0.04em",
    flexShrink: 0,
  };

  return (
    <div className={className} style={css} aria-hidden>
      {style.mark}
    </div>
  );
}
