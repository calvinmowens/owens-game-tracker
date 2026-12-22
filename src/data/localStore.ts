import { colorFromName } from "./artConfig";
import {
  handFootComponentNames,
  normalizeComponentScores,
} from "../lib/componentScores";
import { sortScoresByDatetime } from "../lib/dates";
import { defaultPlayerColor } from "../lib/playerColor";
import { sortPlayersByDisplayOrder } from "../lib/playerOrder";
import { computeTotal, computeWinners, finalizeScore } from "../lib/scoring";
import { FALLBACK_GAME_ART, SEED_GAMES, SEED_PLAYERS } from "./seedGames";
import type {
  Game,
  GameInput,
  GameUpdateInput,
  Player,
  Score,
  ScoreInput,
} from "./types";

/** Bump when seed catalog/art/status changes so demo mode reloads starter data. */
const STORAGE_KEY = "game-score-tracker:v5-player-colors";

type Db = {
  games: Game[];
  players: Player[];
  scores: Score[];
};

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

function defaultDb(): Db {
  const players: Player[] = SEED_PLAYERS.map((p, i) => ({
    _id: id("player"),
    name: p.name,
    color: p.color ?? defaultPlayerColor(i),
    photoUrl: p.photoUrl,
  }));

  const games: Game[] = SEED_GAMES.map((g) => ({
    _id: id("game"),
    ...g,
  }));

  return { games, players, scores: [] };
}

function migrateHandFoot(db: Db): Db {
  let changed = false;
  for (const game of db.games) {
    if (game.name !== "Hand & Foot") continue;
    const canonical = handFootComponentNames();
    const needsSplit =
      game.components.includes("Round 1") &&
      !game.components.includes("Round 1 Books & bonus points");
    const needsRename = game.components.some(
      (c) =>
        c.includes("Points Card") ||
        c.includes("Bonus Points") ||
        c.includes("Card Points"),
    );
    const needsCase = game.components.some(
      (c, i) => canonical[i] !== undefined && c !== canonical[i],
    );
    if (needsSplit || needsRename || needsCase) {
      game.components = canonical;
      game.notes =
        "Four-deal game. Each round: Books & bonus points + Card points (sum = round total).";
      changed = true;
    }
  }
  if (changed) save(db);
  return db;
}

function migrateTiebreaker(db: Db): Db {
  let changed = false;
  for (const game of db.games) {
    if (game.name !== "7 Wonders Duel") continue;
    if (game.tiebreakerComponent) continue;
    if (!game.components.includes("Blue cards")) continue;
    game.tiebreakerComponent = "Blue cards";
    changed = true;
  }
  if (changed) save(db);
  return db;
}

function winnerIdsMatch(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((id, i) => id === sb[i]);
}

/** Refresh stored winnerIds when game tiebreaker settings change. */
function migrateStoredWinners(db: Db): Db {
  let changed = false;
  for (const score of db.scores) {
    const game = db.games.find((g) => g._id === score.gameId);
    if (!game) continue;
    const next = computeWinners(
      score.entries,
      game.winnerRule,
      game.tiebreakerComponent,
    );
    if (!winnerIdsMatch(score.winnerIds, next)) {
      score.winnerIds = next;
      changed = true;
    }
  }
  if (changed) save(db);
  return db;
}

function migratePlayerOrder(db: Db): Db {
  const sorted = sortPlayersByDisplayOrder(db.players);
  const changed = sorted.some((p, i) => p._id !== db.players[i]?._id);
  if (changed) {
    db.players = sorted;
    save(db);
  }
  return db;
}

function load(): Db {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = defaultDb();
      save(seeded);
      return seeded;
    }
    return migratePlayerOrder(
      migrateStoredWinners(
        migrateTiebreaker(migrateHandFoot(JSON.parse(raw) as Db)),
      ),
    );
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

  updateGame(gameId: string, input: GameUpdateInput): void {
    const db = load();
    const idx = db.games.findIndex((g) => g._id === gameId);
    if (idx < 0) throw new Error("Game not found");
    const { tiebreakerComponent, ...rest } = input;
    const next = { ...db.games[idx], ...rest };
    if (tiebreakerComponent === null) {
      delete next.tiebreakerComponent;
    } else if (tiebreakerComponent !== undefined) {
      next.tiebreakerComponent = tiebreakerComponent;
    }
    db.games[idx] = next;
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
    return sortPlayersByDisplayOrder(load().players);
  },

  updatePlayer(
    playerId: string,
    patch: Partial<Pick<Player, "name" | "photoUrl" | "color">>,
  ): void {
    const db = load();
    const idx = db.players.findIndex((p) => p._id === playerId);
    if (idx < 0) throw new Error("Player not found");
    db.players[idx] = { ...db.players[idx], ...patch };
    save(db);
    notify();
  },

  deletePlayer(playerId: string): void {
    const db = load();
    db.players = db.players.filter((p) => p._id !== playerId);
    save(db);
    notify();
  },

  async uploadPlayerPhoto(playerId: string, blob: Blob): Promise<void> {
    const dataUrl = await blobToDataUrl(blob);
    localApi.updatePlayer(playerId, { photoUrl: dataUrl });
  },

  addPlayer(name: string, color?: string): string {
    const db = load();
    const player: Player = {
      _id: id("player"),
      name,
      color: color ?? defaultPlayerColor(db.players.length),
    };
    db.players.push(player);
    save(db);
    notify();
    return player._id;
  },

  listScores(): Score[] {
    return sortScoresByDatetime(load().scores);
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
      game.tiebreakerComponent,
    );

    const score: Score = {
      _id: id("score"),
      gameId: input.gameId,
      playedAt: input.playedAt,
      startedAt: input.startedAt ?? Date.now(),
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
      game.tiebreakerComponent,
    );

    db.scores[idx] = {
      ...db.scores[idx],
      gameId: input.gameId,
      playedAt: input.playedAt,
      ...(input.startedAt !== undefined
        ? { startedAt: input.startedAt }
        : {}),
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

  setScoreComponent(
    scoreId: string,
    playerId: string,
    component: string,
    value: number,
  ): void {
    const db = load();
    const score = db.scores.find((s) => s._id === scoreId);
    if (!score) throw new Error("Score not found");
    const game = db.games.find((g) => g._id === score.gameId);
    if (!game) throw new Error("Game not found");
    if (!game.components.includes(component)) {
      throw new Error(`Unknown component: ${component}`);
    }
    const safe = Number.isFinite(value) ? value : 0;
    let found = false;
    score.entries = score.entries.map((entry) => {
      if (entry.playerId !== playerId) return entry;
      found = true;
      const componentScores = normalizeComponentScores(
        { ...entry.componentScores, [component]: safe },
        game.components,
      );
      return {
        ...entry,
        componentScores,
        total: computeTotal(componentScores, game.components),
      };
    });
    if (!found) throw new Error("Player is not in this score");
    score.winnerIds = computeWinners(
      score.entries,
      game.winnerRule,
      game.tiebreakerComponent,
    );
    save(db);
    notify();
  },

  setScoreInstantVictory(
    scoreId: string,
    playerId: string,
    label: string | null,
  ): void {
    const db = load();
    const score = db.scores.find((s) => s._id === scoreId);
    if (!score) throw new Error("Score not found");
    const game = db.games.find((g) => g._id === score.gameId);
    if (!game) throw new Error("Game not found");
    if (!score.entries.some((e) => e.playerId === playerId)) {
      throw new Error("Player is not in this score");
    }
    score.entries = score.entries.map((entry) => {
      if (label === null) {
        if (entry.playerId !== playerId) return entry;
        return { ...entry, instantVictory: null };
      }
      return {
        ...entry,
        instantVictory: entry.playerId === playerId ? label : null,
      };
    });
    score.winnerIds = computeWinners(
      score.entries,
      game.winnerRule,
      game.tiebreakerComponent,
    );
    save(db);
    notify();
  },

  setScorePlayedAt(
    scoreId: string,
    playedAt: number,
    startedAt?: number,
  ): void {
    const db = load();
    const score = db.scores.find((s) => s._id === scoreId);
    if (!score) throw new Error("Score not found");
    score.playedAt = playedAt;
    if (startedAt !== undefined) score.startedAt = startedAt;
    save(db);
    notify();
  },

  setScoreStatus(scoreId: string, status: "in_progress" | "completed"): void {
    const db = load();
    const score = db.scores.find((s) => s._id === scoreId);
    if (!score) throw new Error("Score not found");
    score.status = status;
    save(db);
    notify();
  },

  setScorePlayers(scoreId: string, playerIds: string[]): void {
    const db = load();
    const score = db.scores.find((s) => s._id === scoreId);
    if (!score) throw new Error("Score not found");
    const game = db.games.find((g) => g._id === score.gameId);
    if (!game) throw new Error("Game not found");
    if (playerIds.length === 0) throw new Error("At least one player is required");

    const existing = new Map(score.entries.map((e) => [e.playerId, e]));
    score.entries = playerIds.map((playerId) => {
      const prev = existing.get(playerId);
      if (prev) {
        const componentScores = normalizeComponentScores(
          prev.componentScores,
          game.components,
        );
        return {
          ...prev,
          componentScores,
          total: computeTotal(componentScores, game.components),
        };
      }
      const componentScores = normalizeComponentScores({}, game.components);
      return {
        playerId,
        componentScores,
        instantVictory: null,
        total: computeTotal(componentScores, game.components),
      };
    });
    score.winnerIds = computeWinners(
      score.entries,
      game.winnerRule,
      game.tiebreakerComponent,
    );
    save(db);
    notify();
  },
};

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
