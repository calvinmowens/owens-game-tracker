import { FlaskConical, Swords } from "lucide-react";

type Props = {
  label?: string | null;
  className?: string;
};

/** Compact badge for Military / Science (or generic) instant wins. */
export function InstantVictoryBadge({ label, className }: Props) {
  if (!label) return null;
  const lower = label.toLowerCase();
  const Icon = lower.includes("science")
    ? FlaskConical
    : lower.includes("military")
      ? Swords
      : Swords;

  return (
    <span
      className={["badge badge-instant", className].filter(Boolean).join(" ")}
      title={label}
    >
      <Icon size={12} aria-hidden />
      {label}
    </span>
  );
}
