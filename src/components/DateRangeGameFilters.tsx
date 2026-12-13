import type { Game } from "../data/types";
import { DATE_RANGES, type DateRangeKey } from "../lib/analytics";

export type DateRangeGameFiltersProps = {
  range: DateRangeKey;
  onRangeChange: (range: DateRangeKey) => void;
  gameFilter: string;
  onGameFilterChange: (gameId: string) => void;
  games: Game[];
};

/** Shared Date range + Game selects (Analytics, History). */
export function DateRangeGameFilters({
  range,
  onRangeChange,
  gameFilter,
  onGameFilterChange,
  games,
}: DateRangeGameFiltersProps) {
  return (
  <>
      <label className="field">
        <span>Date range</span>
        <select
          value={range}
          onChange={(e) => onRangeChange(e.target.value as DateRangeKey)}
        >
          {DATE_RANGES.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Game</span>
        <select
          value={gameFilter}
          onChange={(e) => onGameFilterChange(e.target.value)}
        >
          <option value="all">All games</option>
          {games.map((g) => (
            <option key={g._id} value={g._id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}