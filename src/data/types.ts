import type { WinnerRule } from "../lib/scoring";

export type { WinnerRule };

export type Game = {
  _id: string;
  name: string;
  imageUrl?: string;

  accentColor?: string;

  avgPlayMinutes?: number;
  components: string[];
  minPlayers: number;
  maxPlayers: number;
  winnerRule: WinnerRule;
  notes?: string;

  instantVictories?: string[];
  tiebreakerComponents?: string[];
};

export type Player = {
  _id: string;
  name: string;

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

  startedAt?: number;
  entries: ScoreEntry[];
  winnerIds: string[];
  notes?: string;

  status?: ScoreStatus;

  importKey?: string;
};

export type GameInput = {
  name: string;
  components: string[];
  minPlayers: number;
  maxPlayers: number;
  winnerRule: WinnerRule;
  notes?: string;
  imageUrl?: string;
  accentColor?: string;
  avgPlayMinutes?: number;
  instantVictories?: string[];
  tiebreakerComponents?: string[];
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

export function formatPlayerCount(min: number, max: number): string {
  if (min === max) return `${min} player${min === 1 ? "" : "s"}`;
  return `${min}–${max} players`;
}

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
