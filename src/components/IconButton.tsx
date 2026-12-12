import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
  tone?: "default" | "danger" | "primary";
};

/** Circular icon control with accessible name + native tooltip via title. */
export function IconButton({
  label,
  children,
  tone = "default",
  className,
  ...rest
}: Props) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={[
        "icon-btn",
        tone === "danger" ? "icon-btn--danger" : "",
        tone === "primary" ? "icon-btn--primary" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
