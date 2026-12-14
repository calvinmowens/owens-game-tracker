/** Inline SVG icons for the bottom tab bar (shared stroke style). */

type IconProps = { className?: string };

const stroke = {
  fill: "none" as const,
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function MeepleIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <circle cx="12" cy="6.5" r="2.75" {...stroke} />
      <path
        d="M8.2 11.2c1.1-1.2 2.4-1.8 3.8-1.8s2.7.6 3.8 1.8c1.3 1.4 2 3.2 2.2 5.3H6c.2-2.1.9-3.9 2.2-5.3Z"
        {...stroke}
      />
      <path d="M9.2 21h5.6l-1-4.2h-3.6L9.2 21Z" {...stroke} />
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

export function GearIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <circle cx="12" cy="12" r="3" {...stroke} />
      <path
        d="M12 3.75v2.1M12 18.15v2.1M4.98 6.75l1.48 1.48M17.54 15.77l1.48 1.48M3.75 12h2.1M18.15 12h2.1M4.98 17.25l1.48-1.48M17.54 8.23l1.48-1.48"
        {...stroke}
      />
    </svg>
  );
}
