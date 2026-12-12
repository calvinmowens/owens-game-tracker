import { NavLink } from "react-router-dom";

const TABS = [
  { to: "/", label: "Log", end: true },
  { to: "/analytics", label: "Analytics", end: false },
  { to: "/history", label: "History", end: false },
] as const;

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            isActive ? "bottom-nav__link is-active" : "bottom-nav__link"
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
