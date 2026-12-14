/** Inline SVG icons for the bottom tab bar (shared stroke style). */

type IconProps = { className?: string };

const stroke = {
  fill: "none" as const,
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Chess-style pawn for the Games catalog tab. */
export function PawnIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <circle cx="12" cy="6.25" r="2.6" {...stroke} />
      <path
        d="M9.6 10.4c.7-.55 1.5-.85 2.4-.85s1.7.3 2.4.85c1.05.85 1.7 2.15 1.85 3.85H7.75c.15-1.7.8-3 1.85-3.85Z"
        {...stroke}
      />
      <path d="M8.2 14.25h7.6" {...stroke} />
      <path
        d="M7.5 20.5h9l-1.15-4.6H8.65L7.5 20.5Z"
        {...stroke}
      />
    </svg>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <circle cx="12" cy="12" r="8.25" {...stroke} />
      <path d="M12 8.2V12l2.8 1.8" {...stroke} />
    </svg>
  );
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <path d="M5.5 7.5h13" {...stroke} />
      <path d="M5.5 12h13" {...stroke} />
      <path d="M5.5 16.5h13" {...stroke} />
    </svg>
  );
}

export function ChartIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <path d="M4.5 19.5h15" {...stroke} />
      <path d="M7 19.5V11" {...stroke} />
      <path d="M12 19.5V6.5" {...stroke} />
      <path d="M17 19.5v-5" {...stroke} />
    </svg>
  );
}

/** Classic cog/gear for Settings. */
export function GearIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <circle cx="12" cy="12" r="2.75" {...stroke} />
      <path
        d="M19.4 13.1a1.2 1.2 0 0 0 .24 1.32l.06.06a1.45 1.45 0 0 1-2.05 2.05l-.06-.06a1.2 1.2 0 0 0-1.32-.24 1.2 1.2 0 0 0-.73 1.1V17.5a1.45 1.45 0 0 1-2.9 0v-.09a1.2 1.2 0 0 0-.73-1.1 1.2 1.2 0 0 0-1.32.24l-.06.06a1.45 1.45 0 1 1-2.05-2.05l.06-.06a1.2 1.2 0 0 0 .24-1.32 1.2 1.2 0 0 0-1.1-.73H6.5a1.45 1.45 0 0 1 0-2.9h.09a1.2 1.2 0 0 0 1.1-.73 1.2 1.2 0 0 0-.24-1.32l-.06-.06a1.45 1.45 0 1 1 2.05-2.05l.06.06a1.2 1.2 0 0 0 1.32.24 1.2 1.2 0 0 0 .73-1.1V6.5a1.45 1.45 0 0 1 2.9 0v.09a1.2 1.2 0 0 0 .73 1.1 1.2 1.2 0 0 0 1.32-.24l.06-.06a1.45 1.45 0 1 1 2.05 2.05l-.06.06a1.2 1.2 0 0 0-.24 1.32 1.2 1.2 0 0 0 1.1.73H17.5a1.45 1.45 0 0 1 0 2.9h-.09a1.2 1.2 0 0 0-1.1.73Z"
        {...stroke}
      />
    </svg>
  );
}
