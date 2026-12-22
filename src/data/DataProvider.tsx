import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { localApi, subscribeLocal } from "./localStore";
import type {
  Game,
  GameInput,
  GameUpdateInput,
  Player,
  Score,
  ScoreInput,
} from "./types";

export type PlayerPatch = Partial<Pick<Player, "name" | "photoUrl" | "color">>;

export type DataApi = {
  mode: "local" | "convex";
  games: Game[];
  players: Player[];
  scores: Score[];
  createGame: (input: GameInput) => Promise<string>;
  updateGame: (gameId: string, input: GameUpdateInput) => Promise<void>;
  deleteGame: (gameId: string) => Promise<void>;
  addPlayer: (name: string, color?: string) => Promise<string>;
  updatePlayer: (playerId: string, patch: PlayerPatch) => Promise<void>;
  deletePlayer: (playerId: string) => Promise<void>;
  /** Center-cropped blob already prepared by the UI. */
  uploadPlayerPhoto: (playerId: string, blob: Blob) => Promise<void>;
  createScore: (input: ScoreInput) => Promise<string>;
  updateScore: (scoreId: string, input: ScoreInput) => Promise<void>;
  deleteScore: (scoreId: string) => Promise<void>;
  /** Patch one cell from the latest document (multi-device safe). */
  setScoreComponent: (
    scoreId: string,
    playerId: string,
    component: string,
    value: number,
  ) => Promise<void>;
  setScoreInstantVictory: (
    scoreId: string,
    playerId: string,
    label: string | null,
  ) => Promise<void>;
  setScorePlayedAt: (
    scoreId: string,
    playedAt: number,
    startedAt?: number,
  ) => Promise<void>;
  setScoreStatus: (
    scoreId: string,
    status: "in_progress" | "completed",
  ) => Promise<void>;
  setScorePlayers: (scoreId: string, playerIds: string[]) => Promise<void>;
  getGame: (gameId: string) => Game | undefined;
  getScore: (scoreId: string) => Score | undefined;
};

export const DataContext = createContext<DataApi | null>(null);

function useLocalSnapshot() {
  const subscribe = useCallback((onStoreChange: () => void) => {
    return subscribeLocal(onStoreChange);
  }, []);

  const getSnapshot = useCallback(() => {
    // Stringify so useSyncExternalStore sees a new snapshot when data changes.
    return JSON.stringify({
      games: localApi.listGames(),
      players: localApi.listPlayers(),
      scores: localApi.listScores(),
    });
  }, []);

  const json = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return JSON.parse(json) as {
    games: Game[];
    players: Player[];
    scores: Score[];
  };
}

/**
 * Local demo provider (localStorage). Used when VITE_CONVEX_URL is not set.
 * Swap to Convex hooks in ConvexDataProvider once the project is linked.
 */
export function LocalDataProvider({ children }: { children: ReactNode }) {
  const snap = useLocalSnapshot();

  const api = useMemo<DataApi>(
    () => ({
      mode: "local",
      games: snap.games,
      players: snap.players,
      scores: snap.scores,
      createGame: async (input) => localApi.createGame(input),
      updateGame: async (gameId, input) => localApi.updateGame(gameId, input),
      deleteGame: async (gameId) => localApi.deleteGame(gameId),
      addPlayer: async (name, color) => localApi.addPlayer(name, color),
      updatePlayer: async (playerId, patch) =>
        localApi.updatePlayer(playerId, patch),
      deletePlayer: async (playerId) => localApi.deletePlayer(playerId),
      uploadPlayerPhoto: async (playerId, blob) =>
        localApi.uploadPlayerPhoto(playerId, blob),
      createScore: async (input) => localApi.createScore(input),
      updateScore: async (scoreId, input) =>
        localApi.updateScore(scoreId, input),
      deleteScore: async (scoreId) => localApi.deleteScore(scoreId),
      setScoreComponent: async (scoreId, playerId, component, value) =>
        localApi.setScoreComponent(scoreId, playerId, component, value),
      setScoreInstantVictory: async (scoreId, playerId, label) =>
        localApi.setScoreInstantVictory(scoreId, playerId, label),
      setScorePlayedAt: async (scoreId, playedAt, startedAt) =>
        localApi.setScorePlayedAt(scoreId, playedAt, startedAt),
      setScoreStatus: async (scoreId, status) =>
        localApi.setScoreStatus(scoreId, status),
      setScorePlayers: async (scoreId, playerIds) =>
        localApi.setScorePlayers(scoreId, playerIds),
      getGame: (gameId) => localApi.getGame(gameId),
      getScore: (scoreId) => localApi.getScore(scoreId),
    }),
    [snap],
  );

  return <DataContext.Provider value={api}>{children}</DataContext.Provider>;
}

export function useData(): DataApi {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside a DataProvider");
  return ctx;
}
