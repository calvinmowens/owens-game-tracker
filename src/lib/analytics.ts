import { isCompleted, type Game, type Player, type Score } from "../data/types";

export type DateRangeKey =
  | "all"
  | "7d"
  | "30d"
  | "90d"
  | "6m"
  | "1y";

export const DATE_RANGES: Array<{ key: DateRangeKey; label: string }> = [
  { key: "all", label: "All time" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
  { key: "6m", label: "Last 6 months" },
  { key: "1y", label: "Last year" },
];

export function rangeStart(key: DateRangeKey, now = Date.now()): number | null {
  const day = 24 * 60 * 60 * 1000;
  switch (key) {
    case "all":
      return null;
    case "7d":
      return now - 7 * day;
    case "30d":
      return now - 30 * day;
    case "90d":
      return now - 90 * day;
    case "6m":
      return now - 182 * day;
    case "1y":
      return now - 365 * day;
  }
}

export function filterScores(
  scores: Score[],
  opts: {
    range: DateRangeKey;
    gameIds: string[] | null;
    /** When true, in-progress drafts are included (In progress tab). */
    includeDrafts?: boolean;
    /** Injected clock for tests; defaults to now. */
    now?: number;
  },
): Score[] {
  const start = rangeStart(opts.range, opts.now);
  return scores.filter((s) => {
    if (!opts.includeDrafts && !isCompleted(s)) return false;
    if (start !== null && s.playedAt < start) return false;
    if (opts.gameIds && opts.gameIds.length > 0 && !opts.gameIds.includes(s.gameId)) {
      return false;
    }
    return true;
  });
}

export type PlayerStats = {
  playerId: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  /** Consecutive sole wins ending at the most recent filtered game. */
  currentStreak: number;
  /** Longest sole-win streak within the filtered set. */
  bestStreak: number;
  scores: number[];
};

/** Sole winner only — ties and non-wins break a streak. */
export function isSoleWinner(score: Score, playerId: string): boolean {
  return score.winnerIds.length === 1 && score.winnerIds[0] === playerId;
}

/**
 * Current + best win streaks over `scores` (already filtered).
 * Chronological by playedAt; only games the player appeared in count.
 */
export function winStreaks(
  scores: Score[],
  playerId: string,
): { current: number; best: number } {
  const relevant = scores
    .filter((s) => s.entries.some((e) => e.playerId === playerId))
    .slice()
    .sort((a, b) => a.playedAt - b.playedAt || a._id.localeCompare(b._id));

  if (relevant.length === 0) return { current: 0, best: 0 };

  let best = 0;
  let run = 0;
  for (const score of relevant) {
    if (isSoleWinner(score, playerId)) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }

  let current = 0;
  for (let i = relevant.length - 1; i >= 0; i -= 1) {
    if (!isSoleWinner(relevant[i]!, playerId)) break;
    current += 1;
  }

  return { current, best };
}

export function statsForPlayer(
  scores: Score[],
  playerId: string,
): PlayerStats {
  const relevant = scores.filter((s) =>
    s.entries.some((e) => e.playerId === playerId),
  );
  const totals = relevant.map(
    (s) => s.entries.find((e) => e.playerId === playerId)!.total,
  );
  const wins = relevant.filter((s) => isSoleWinner(s, playerId)).length;
  const gamesPlayed = relevant.length;
  const streaks = winStreaks(scores, playerId);
  return {
    playerId,
    gamesPlayed,
    wins,
    winRate: gamesPlayed === 0 ? 0 : wins / gamesPlayed,
    currentStreak: streaks.current,
    bestStreak: streaks.best,
    scores: totals,
  };
}

export type HeadToHead = {
  played: number;
  aWins: number;
  bWins: number;
  ties: number;
};

export function headToHead(
  scores: Score[],
  aId: string,
  bId: string,
): HeadToHead {
  const both = scores.filter(
    (s) =>
      s.entries.some((e) => e.playerId === aId) &&
      s.entries.some((e) => e.playerId === bId),
  );
  let aWins = 0;
  let bWins = 0;
  let ties = 0;
  for (const s of both) {
    const aWon = s.winnerIds.includes(aId);
    const bWon = s.winnerIds.includes(bId);
    if (aWon && bWon) ties += 1;
    else if (aWon) aWins += 1;
    else if (bWon) bWins += 1;
    else ties += 1;
  }
  return { played: both.length, aWins, bWins, ties };
}

export type PerGameRow = {
  gameId: string;
  gameName: string;
  aWins: number;
  bWins: number;
  played: number;
};

export function perGameBreakdown(
  scores: Score[],
  games: Game[],
  aId: string,
  bId: string,
): PerGameRow[] {
  const byGame = new Map<string, Score[]>();
  for (const s of scores) {
    if (
      !s.entries.some((e) => e.playerId === aId) ||
      !s.entries.some((e) => e.playerId === bId)
    ) {
      continue;
    }
    const list = byGame.get(s.gameId) ?? [];
    list.push(s);
    byGame.set(s.gameId, list);
  }

  return [...byGame.entries()]
    .map(([gameId, list]) => {
      const h2h = headToHead(list, aId, bId);
      const game = games.find((g) => g._id === gameId);
      return {
        gameId,
        gameName: game?.name ?? "Unknown",
        aWins: h2h.aWins,
        bWins: h2h.bWins,
        played: h2h.played,
      };
    })
    .sort((a, b) => b.played - a.played);
}

export function playerName(players: Player[], id: string): string {
  return players.find((p) => p._id === id)?.name ?? "Unknown";
}

export function trendPoints(
  scores: Score[],
  playerId: string,
): Array<{ date: string; total: number; ts: number }> {
  return scores
    .filter((s) => s.entries.some((e) => e.playerId === playerId))
    .map((s) => {
      const entry = s.entries.find((e) => e.playerId === playerId)!;
      return {
        ts: s.playedAt,
        date: new Date(s.playedAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        total: entry.total,
      };
    })
    .sort((a, b) => a.ts - b.ts);
}

/** Completed games in the active filter (drafts already excluded). */
export function totalGamesPlayed(scores: Score[]): number {
  return scores.length;
}

export type WinsBucketGranularity = "day" | "week" | "month";

/** Day buckets for ≤30d ranges; week for 90d/6m; month for 1y/all. */
export function winsBucketGranularity(
  range: DateRangeKey,
): WinsBucketGranularity {
  if (range === "7d" || range === "30d") return "day";
  if (range === "90d" || range === "6m") return "week";
  return "month";
}

function startOfUtcDay(ts: number): number {
  const d = new Date(ts);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function bucketStart(ts: number, granularity: WinsBucketGranularity): number {
  const day = startOfUtcDay(ts);
  if (granularity === "day") return day;
  const d = new Date(day);
  if (granularity === "month") {
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  }
  // week: Monday-start UTC
  const dow = d.getUTCDay(); // 0 Sun … 6 Sat
  const offset = dow === 0 ? 6 : dow - 1;
  return day - offset * 24 * 60 * 60 * 1000;
}

function formatBucketLabel(
  ts: number,
  granularity: WinsBucketGranularity,
): string {
  const d = new Date(ts);
  if (granularity === "month") {
    return d.toLocaleDateString(undefined, {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });
  }
  if (granularity === "week") {
    return `Week of ${d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    })}`;
  }
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export type WinsOverTimeRow = {
  label: string;
  ts: number;
  wins: Record<string, number>;
};

/**
 * Grouped wins-over-time. A player scores 1 only as the sole winner;
 * ties and non-winners are 0.
 */
export function winsOverTime(
  scores: Score[],
  playerIds: string[],
  granularity: WinsBucketGranularity,
): WinsOverTimeRow[] {
  const map = new Map<number, WinsOverTimeRow>();

  for (const score of scores) {
    const ts = bucketStart(score.playedAt, granularity);
    let row = map.get(ts);
    if (!row) {
      row = {
        ts,
        label: formatBucketLabel(ts, granularity),
        wins: Object.fromEntries(playerIds.map((id) => [id, 0])),
      };
      map.set(ts, row);
    }
    const soleWinner =
      score.winnerIds.length === 1 ? score.winnerIds[0] : null;
    for (const id of playerIds) {
      if (soleWinner === id) {
        row.wins[id] = (row.wins[id] ?? 0) + 1;
      }
    }
  }

  return [...map.values()].sort((a, b) => a.ts - b.ts);
}

/** Flatten wins rows for Recharts (one key per player id). */
export function winsOverTimeChartData(
  rows: WinsOverTimeRow[],
): Array<Record<string, string | number>> {
  return rows.map((row) => ({
    label: row.label,
    ts: row.ts,
    ...row.wins,
  }));
}
