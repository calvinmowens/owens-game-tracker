import { useMutation, useQuery } from "convex/react";
import { useMemo, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { DataContext, type DataApi } from "./DataProvider";
import { FALLBACK_GAME_ART } from "./seedGames";
import type { Game, Player, Score } from "./types";

function asGame(doc: {
  _id: Id<"games">;
  name: string;
  imageUrl?: string;
  components: string[];
  minPlayers: number;
  maxPlayers: number;
  winnerRule: "highest" | "lowest";
  notes?: string;
}): Game {
  return {
    _id: doc._id,
    name: doc.name,
    imageUrl: doc.imageUrl,
    components: doc.components,
    minPlayers: doc.minPlayers,
    maxPlayers: doc.maxPlayers,
    winnerRule: doc.winnerRule,
    notes: doc.notes,
  };
}

function asPlayer(doc: {
  _id: Id<"players">;
  name: string;
  photoUrl?: string;
}): Player {
  return {
    _id: doc._id,
    name: doc.name,
    photoUrl: doc.photoUrl,
  };
}

function asScore(doc: {
  _id: Id<"scores">;
  gameId: Id<"games">;
  playedAt: number;
  entries: Score["entries"];
  winnerIds: Id<"players">[];
  notes?: string;
}): Score {
  return {
    _id: doc._id,
    gameId: doc.gameId,
    playedAt: doc.playedAt,
    entries: doc.entries.map((e) => ({
      playerId: e.playerId,
      componentScores: e.componentScores,
      total: e.total,
    })),
    winnerIds: doc.winnerIds.map(String),
    notes: doc.notes,
  };
}

/** Live Convex-backed data — used when VITE_CONVEX_URL is set. */
export function ConvexDataProvider({ children }: { children: ReactNode }) {
  const gamesRaw = useQuery(api.games.list);
  const playersRaw = useQuery(api.players.list);
  const scoresRaw = useQuery(api.scores.list);

  const createGameMut = useMutation(api.games.create);
  const updateGameMut = useMutation(api.games.update);
  const removeGameMut = useMutation(api.games.remove);
  const createPlayerMut = useMutation(api.players.create);
  const updatePlayerMut = useMutation(api.players.update);
  const createScoreMut = useMutation(api.scores.create);
  const updateScoreMut = useMutation(api.scores.update);
  const removeScoreMut = useMutation(api.scores.remove);

  const games = useMemo(
    () => (gamesRaw ?? []).map(asGame),
    [gamesRaw],
  );
  const players = useMemo(
    () => (playersRaw ?? []).map(asPlayer),
    [playersRaw],
  );
  const scores = useMemo(
    () => (scoresRaw ?? []).map(asScore),
    [scoresRaw],
  );

  const apiValue = useMemo<DataApi>(
    () => ({
      mode: "convex",
      games,
      players,
      scores,
      createGame: async (input) => {
        const id = await createGameMut({
          ...input,
          imageUrl: input.imageUrl || FALLBACK_GAME_ART,
        });
        return String(id);
      },
      updateGame: async (gameId, input) => {
        await updateGameMut({
          gameId: gameId as Id<"games">,
          ...input,
        });
      },
      deleteGame: async (gameId) => {
        await removeGameMut({ gameId: gameId as Id<"games"> });
      },
      addPlayer: async (name) => {
        const id = await createPlayerMut({ name });
        return String(id);
      },
      updatePlayer: async (playerId, patch) => {
        await updatePlayerMut({
          playerId: playerId as Id<"players">,
          ...patch,
        });
      },
      createScore: async (input) => {
        const id = await createScoreMut({
          gameId: input.gameId as Id<"games">,
          playedAt: input.playedAt,
          entries: input.entries.map((e) => ({
            playerId: e.playerId as Id<"players">,
            componentScores: e.componentScores,
          })),
          notes: input.notes,
        });
        return String(id);
      },
      updateScore: async (scoreId, input) => {
        await updateScoreMut({
          scoreId: scoreId as Id<"scores">,
          gameId: input.gameId as Id<"games">,
          playedAt: input.playedAt,
          entries: input.entries.map((e) => ({
            playerId: e.playerId as Id<"players">,
            componentScores: e.componentScores,
          })),
          notes: input.notes,
        });
      },
      deleteScore: async (scoreId) => {
        await removeScoreMut({ scoreId: scoreId as Id<"scores"> });
      },
      getGame: (gameId) => games.find((g: Game) => g._id === gameId),
      getScore: (scoreId) => scores.find((s: Score) => s._id === scoreId),
    }),
    [
      games,
      players,
      scores,
      createGameMut,
      updateGameMut,
      removeGameMut,
      createPlayerMut,
      updatePlayerMut,
      createScoreMut,
      updateScoreMut,
      removeScoreMut,
    ],
  );

  const loading =
    gamesRaw === undefined ||
    playersRaw === undefined ||
    scoresRaw === undefined;

  return (
    <DataContext.Provider value={apiValue}>
      {loading ? (
        <div className="page">
          <p className="lede">Connecting to Convex…</p>
        </div>
      ) : (
        children
      )}
    </DataContext.Provider>
  );
}
