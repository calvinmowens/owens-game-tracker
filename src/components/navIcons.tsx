/** Inline SVG icons for the bottom tab bar (shared stroke style). */

type IconProps = { className?: string };

const stroke = {
  fill: "none" as const,
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/**
 * Classic chess pawn: round head, collar, tapered body, flared pedestal base.
 * Symmetric about x=12; head/collar/body do not overlap.
 */
export function PawnIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <circle cx="12" cy="4.9" r="2.2" {...stroke} />
      <path d="M9 7.85h6" {...stroke} />
      <path
        d="M10.35 7.85c-1.7 2.25-2.6 5.1-2.75 7.9H6.2v2.7h11.6v-2.7h-1.4c-.15-2.8-1.05-5.65-2.75-7.9"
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

/** 8 evenly spaced teeth + center hole (programmatic gear geometry). */
const GEAR_8_PATH =
  "M 10.732 3.09 L 13.268 3.09 L 12.867 5.911 A 6.15 6.15 0 0 1 15.693 7.082 L 17.404 4.803 L 19.197 6.596 L 16.918 8.307 A 6.15 6.15 0 0 1 18.089 11.133 L 20.91 10.732 L 20.91 13.268 L 18.089 12.867 A 6.15 6.15 0 0 1 16.918 15.693 L 19.197 17.404 L 17.404 19.197 L 15.693 16.918 A 6.15 6.15 0 0 1 12.867 18.089 L 13.268 20.91 L 10.732 20.91 L 11.133 18.089 A 6.15 6.15 0 0 1 8.307 16.918 L 6.596 19.197 L 4.803 17.404 L 7.082 15.693 A 6.15 6.15 0 0 1 5.911 12.867 L 3.09 13.268 L 3.09 10.732 L 5.911 11.133 A 6.15 6.15 0 0 1 7.082 8.307 L 4.803 6.596 L 6.596 4.803 L 8.307 7.082 A 6.15 6.15 0 0 1 11.133 5.911 L 10.732 3.09 Z";

export function GearIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <path d={GEAR_8_PATH} {...stroke} />
      <circle cx="12" cy="12" r="2.85" {...stroke} />
    </svg>
  );
}
