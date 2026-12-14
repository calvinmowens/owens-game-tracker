import { NavLink } from "react-router-dom";
import { useData } from "../data/DataProvider";
import { isInProgress } from "../data/types";
import {
  ChartIcon,
  ClockIcon,
  GearIcon,
  MenuIcon,
  PawnIcon,
} from "./navIcons";

/** Order: Games · In progress · Analytics · Log · Settings */
const TABS = [
  { to: "/", label: "Games", end: true, Icon: PawnIcon },
  {
    to: "/in-progress",
    label: "In progress",
    end: true,
    Icon: ClockIcon,
    badge: "inProgress" as const,
  },
  { to: "/analytics", label: "Analytics", end: true, Icon: ChartIcon },
  { to: "/history", label: "Log", end: true, Icon: MenuIcon },
  { to: "/games", label: "Settings", end: true, Icon: GearIcon },
] as const;

export function BottomNav() {
  const { scores } = useData();
  const inProgressCount = scores.filter(isInProgress).length;

  return (
    <nav className="bottom-nav" aria-label="Main">
      <div className="bottom-nav__bar">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              isActive ? "bottom-nav__link is-active" : "bottom-nav__link"
            }
          >
            <span className="bottom-nav__icon-wrap">
              <tab.Icon className="bottom-nav__icon" />
              {"badge" in tab && tab.badge === "inProgress" && inProgressCount > 0 ? (
                <span className="bottom-nav__badge" aria-hidden>
                  {inProgressCount > 9 ? "9+" : inProgressCount}
                </span>
              ) : null}
            </span>
            <span className="bottom-nav__label">{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
