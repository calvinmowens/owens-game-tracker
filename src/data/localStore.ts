import { colorFromName } from "./artConfig";
import { finalizeScore } from "../lib/scoring";
import { FALLBACK_GAME_ART, SEED_GAMES, SEED_PLAYERS } from "./seedGames";
import type { Game, GameInput, Player, Score, ScoreInput } from "./types";

/** Bump when seed catalog/art/status changes so demo mode reloads starter data. */
const STORAGE_KEY = "game-score-tracker:v4-drafts-photos";

type Db = {
  games: Game[];
  players: Player[];
  scores: Score[];
};

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

function defaultDb(): Db {
  const players: Player[] = SEED_PLAYERS.map((p) => ({
    _id: id("player"),
    name: p.name,
    photoUrl: p.photoUrl,
  }));

  const games: Game[] = SEED_GAMES.map((g) => ({
    _id: id("game"),
    ...g,
  }));

  return { games, players, scores: [] };
}

function load(): Db {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = defaultDb();
      save(seeded);
      return seeded;
    }
    return JSON.parse(raw) as Db;
  } catch {
    const seeded = defaultDb();
    save(seeded);
    return seeded;
  }
}

function save(db: Db): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeLocal(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((l) => l());
}

export function resetLocalData(): void {
  localStorage.removeItem(STORAGE_KEY);
  notify();
}

export const localApi = {
  listGames(): Game[] {
    return [...load().games].sort((a, b) => a.name.localeCompare(b.name));
  },

  getGame(gameId: string): Game | undefined {
    return load().games.find((g) => g._id === gameId);
  },

  createGame(input: GameInput): string {
    const db = load();
    const game: Game = {
      _id: id("game"),
      ...input,
      imageUrl: input.imageUrl || FALLBACK_GAME_ART,
      accentColor: input.accentColor || colorFromName(input.name),
    };
    db.games.push(game);
    save(db);
    notify();
    return game._id;
  },

  updateGame(gameId: string, input: Partial<GameInput>): void {
    const db = load();
    const idx = db.games.findIndex((g) => g._id === gameId);
    if (idx < 0) throw new Error("Game not found");
    db.games[idx] = { ...db.games[idx], ...input };
    save(db);
    notify();
  },

  deleteGame(gameId: string): void {
    const db = load();
    db.games = db.games.filter((g) => g._id !== gameId);
    db.scores = db.scores.filter((s) => s.gameId !== gameId);
    save(db);
    notify();
  },

  listPlayers(): Player[] {
    return [...load().players];
  },

  updatePlayer(
    playerId: string,
    patch: Partial<Pick<Player, "name" | "photoUrl">>,
  ): void {
    const db = load();
    const idx = db.players.findIndex((p) => p._id === playerId);
    if (idx < 0) throw new Error("Player not found");
    db.players[idx] = { ...db.players[idx], ...patch };
    save(db);
    notify();
  },

  addPlayer(name: string): string {
    const db = load();
    const player: Player = { _id: id("player"), name };
    db.players.push(player);
    save(db);
    notify();
    return player._id;
  },

  listScores(): Score[] {
    return [...load().scores].sort((a, b) => b.playedAt - a.playedAt);
  },

  getScore(scoreId: string): Score | undefined {
    return load().scores.find((s) => s._id === scoreId);
  },

  createScore(input: ScoreInput): string {
    const db = load();
    const game = db.games.find((g) => g._id === input.gameId);
    if (!game) throw new Error("Game not found");

    const finalized = finalizeScore(
      input.entries,
      game.winnerRule,
      game.components,
    );

    const score: Score = {
      _id: id("score"),
      gameId: input.gameId,
      playedAt: input.playedAt,
      entries: finalized.entries,
      winnerIds: finalized.winnerIds,
      notes: input.notes,
      status: input.status ?? "completed",
    };
    db.scores.push(score);
    save(db);
    notify();
    return score._id;
  },

  updateScore(scoreId: string, input: ScoreInput): void {
    const db = load();
    const idx = db.scores.findIndex((s) => s._id === scoreId);
    if (idx < 0) throw new Error("Score not found");
    const game = db.games.find((g) => g._id === input.gameId);
    if (!game) throw new Error("Game not found");

    const finalized = finalizeScore(
      input.entries,
      game.winnerRule,
      game.components,
    );

    db.scores[idx] = {
      ...db.scores[idx],
      gameId: input.gameId,
      playedAt: input.playedAt,
      entries: finalized.entries,
      winnerIds: finalized.winnerIds,
      notes: input.notes,
      status: input.status ?? db.scores[idx].status ?? "completed",
    };
    save(db);
    notify();
  },

  deleteScore(scoreId: string): void {
    const db = load();
    db.scores = db.scores.filter((s) => s._id !== scoreId);
    save(db);
    notify();
  },
};
