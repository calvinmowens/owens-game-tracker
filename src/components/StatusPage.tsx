import type { ReactNode } from "react";

type Props = {
  title: string;
  children: ReactNode;
  tone?: "info" | "error";
};

/** Full-page status used for loading / config / connection messages. */
export function StatusPage({ title, children, tone = "info" }: Props) {
  return (
    <div className="page status-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Owens Game Tracker</p>
          <h1>{title}</h1>
        </div>
      </header>
      <div className={tone === "error" ? "banner banner--error" : "banner"}>
        {children}
      </div>
    </div>
  );
}
