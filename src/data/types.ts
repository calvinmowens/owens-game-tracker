import type { WinnerRule } from "../lib/scoring";

export type { WinnerRule };

/** Shared shapes used by both the local demo store and Convex documents. */

export type Game = {
  _id: string;
  name: string;
  imageUrl?: string;
  /** Hex accent for initials icons (from cover or name hash). */
  accentColor?: string;
  components: string[];
  minPlayers: number;
  maxPlayers: number;
  winnerRule: WinnerRule;
  notes?: string;
};

export type Player = {
  _id: string;
  name: string;
  photoUrl?: string;
};

export type ScoreEntry = {
  playerId: string;
  componentScores: Record<string, number>;
  total: number;
};

export type Score = {
  _id: string;
  gameId: string;
  playedAt: number;
  entries: ScoreEntry[];
  winnerIds: string[];
  notes?: string;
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
};

export type ScoreInput = {
  gameId: string;
  playedAt: number;
  entries: Array<{
    playerId: string;
    componentScores: Record<string, number>;
  }>;
  notes?: string;
};
