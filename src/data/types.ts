import type { WinnerRule } from "../lib/scoring";

export type { WinnerRule };

/** Shared shapes used by both the local demo store and Convex documents. */

export type Game = {
  _id: string;
  name: string;
  imageUrl?: string;
  /** Hex accent (glyph background, cover sample, or name hash). */
  accentColor?: string;
  /** Typical play time in minutes; omit when unknown. */
  avgPlayMinutes?: number;
  components: string[];
  minPlayers: number;
  maxPlayers: number;
  winnerRule: WinnerRule;
  /** Scoring line used when totals tie (same highest/lowest rule). */
  tiebreakerComponent?: string;
  notes?: string;
  /** Instant-win checkbox labels for this game (e.g. Military / Science). */
  instantVictories?: string[];
};

export type Player = {
  _id: string;
  name: string;
  /** Analytics / chart color (hex). */
  color?: string;
  photoUrl?: string;
  photoStorageId?: string;
};

export type ScoreEntry = {
  playerId: string;
  componentScores: Record<string, number>;
  total: number;
  instantVictory?: string | null;
};

export type ScoreStatus = "in_progress" | "completed";

export type Score = {
  _id: string;
  gameId: string;
  playedAt: number;
  /**
   * Hidden start timestamp (epoch ms). Set at create; reset to midnight ET when
   * the play date moves earlier. Omitted on legacy rows — sort falls back to playedAt.
   */
  startedAt?: number;
  entries: ScoreEntry[];
  winnerIds: string[];
  notes?: string;
  /** Missing/undefined treated as completed (legacy rows). */
  status?: ScoreStatus;
};

export type GameInput = {
  name: string;
  components: string[];
  minPlayers: number;
  maxPlayers: number;
  winnerRule: WinnerRule;
  tiebreakerComponent?: string;
  notes?: string;
  imageUrl?: string;
  accentColor?: string;
  avgPlayMinutes?: number;
  instantVictories?: string[];
};

/** `tiebreakerComponent: null` clears a stored tiebreaker on update. */
export type GameUpdateInput = Omit<Partial<GameInput>, "tiebreakerComponent"> & {
  tiebreakerComponent?: string | null;
};

export type ScoreInput = {
  gameId: string;
  playedAt: number;
  startedAt?: number;
  entries: Array<{
    playerId: string;
    componentScores: Record<string, number>;
    instantVictory?: string | null;
  }>;
  notes?: string;
  status?: ScoreStatus;
};

export function scoreStatus(score: Pick<Score, "status">): ScoreStatus {
  return score.status === "in_progress" ? "in_progress" : "completed";
}

export function isInProgress(score: Pick<Score, "status">): boolean {
  return scoreStatus(score) === "in_progress";
}

export function isCompleted(score: Pick<Score, "status">): boolean {
  return scoreStatus(score) === "completed";
}

/** "2 players" when min===max; otherwise "2–4 players". */
export function formatPlayerCount(min: number, max: number): string {
  if (min === max) return `${min} player${min === 1 ? "" : "s"}`;
  return `${min}–${max} players`;
}

/** "~35m" or "~1h 15m"; empty string when unset. */
export function formatAvgPlayTime(minutes?: number): string {
  if (minutes === undefined || minutes === null || !Number.isFinite(minutes)) {
    return "";
  }
  const m = Math.round(minutes);
  if (m < 60) return `~${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (rem === 0) return `~${h}h`;
  return `~${h}h ${rem}m`;
}
