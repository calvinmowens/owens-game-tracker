import { useConvexConnectionState, useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { StatusPage } from "../components/StatusPage";
import { defaultPlayerColor } from "../lib/playerColor";
import {
  getStoredPlayerColor,
  isUnknownColorArgError,
  setStoredPlayerColor,
} from "../lib/playerColorStore";
import { colorFromName } from "./artConfig";
import { DataContext, type DataApi } from "./DataProvider";
import { FALLBACK_GAME_ART } from "./seedGames";
import type { Game, Player, Score } from "./types";

function asGame(doc: {
  _id: Id<"games">;
  name: string;
  imageUrl?: string;
  accentColor?: string;
  avgPlayMinutes?: number;
  components: string[];
  minPlayers: number;
  maxPlayers: number;
  winnerRule: "highest" | "lowest";
  notes?: string;
  instantVictories?: string[];
}): Game {
  return {
    _id: doc._id,
    name: doc.name,
    imageUrl: doc.imageUrl,
    accentColor: doc.accentColor,
    avgPlayMinutes: doc.avgPlayMinutes,
    components: doc.components,
    minPlayers: doc.minPlayers,
    maxPlayers: doc.maxPlayers,
    winnerRule: doc.winnerRule,
    notes: doc.notes,
    instantVictories: doc.instantVictories,
  };
}

function asPlayer(doc: {
  _id: Id<"players">;
  name: string;
  color?: string;
  photoUrl?: string;
  photoStorageId?: Id<"_storage">;
}): Player {
  const id = String(doc._id);
  return {
    _id: id,
    name: doc.name,
    // Prefer server color; fall back to local overlay if prod schema lacks it.
    color: doc.color ?? getStoredPlayerColor(id),
    photoUrl: doc.photoUrl,
    photoStorageId: doc.photoStorageId
      ? String(doc.photoStorageId)
      : undefined,
  };
}

function asScore(doc: {
  _id: Id<"scores">;
  gameId: Id<"games">;
  playedAt: number;
  entries: Score["entries"];
  winnerIds: Id<"players">[];
  notes?: string;
  status?: "in_progress" | "completed";
}): Score {
  return {
    _id: doc._id,
    gameId: doc.gameId,
    playedAt: doc.playedAt,
    entries: doc.entries.map((e) => ({
      playerId: e.playerId,
      componentScores: e.componentScores,
      total: e.total,
      instantVictory: e.instantVictory ?? null,
    })),
    winnerIds: doc.winnerIds.map(String),
    notes: doc.notes,
    status: doc.status,
  };
}

/** Live Convex-backed data — used when VITE_CONVEX_URL is set. */
export function ConvexDataProvider({ children }: { children: ReactNode }) {
  const connection = useConvexConnectionState();
  const [waitedMs, setWaitedMs] = useState(0);
  /** Bump when local color overlay changes so player list re-maps. */
  const [colorEpoch, setColorEpoch] = useState(0);

  const gamesRaw = useQuery(api.games.list);
  const playersRaw = useQuery(api.players.list);
  const scoresRaw = useQuery(api.scores.list);

  const createGameMut = useMutation(api.games.create);
  const updateGameMut = useMutation(api.games.update);
  const removeGameMut = useMutation(api.games.remove);
  const createPlayerMut = useMutation(api.players.create);
  const updatePlayerMut = useMutation(api.players.update);
  const removePlayerMut = useMutation(api.players.remove);
  const generateUploadUrlMut = useMutation(api.players.generateUploadUrl);
  const setPhotoFromStorageMut = useMutation(api.players.setPhotoFromStorage);
  const createScoreMut = useMutation(api.scores.create);
  const updateScoreMut = useMutation(api.scores.update);
  const removeScoreMut = useMutation(api.scores.remove);

  const games = useMemo(
    () => (gamesRaw ?? []).map(asGame),
    [gamesRaw],
  );
  const players = useMemo(
    () => (playersRaw ?? []).map(asPlayer),
    // colorEpoch: re-read localStorage overlay after a color save fallback
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
    [playersRaw, colorEpoch],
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
          accentColor: input.accentColor || colorFromName(input.name),
          avgPlayMinutes: input.avgPlayMinutes,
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
      addPlayer: async (name, color) => {
        const resolved = color ?? defaultPlayerColor(players.length);
        try {
          const id = await createPlayerMut({ name, color: resolved });
          setStoredPlayerColor(String(id), resolved);
          setColorEpoch((n) => n + 1);
          return String(id);
        } catch (err) {
          if (!isUnknownColorArgError(err)) throw err;
          const id = await createPlayerMut({ name });
          setStoredPlayerColor(String(id), resolved);
          setColorEpoch((n) => n + 1);
          return String(id);
        }
      },
      updatePlayer: async (playerId, patch) => {
        const args: {
          playerId: Id<"players">;
          name?: string;
          color?: string;
          photoUrl?: string;
        } = { playerId: playerId as Id<"players"> };
        if (patch.name !== undefined) args.name = patch.name;
        if (patch.color !== undefined) args.color = patch.color;
        if (patch.photoUrl !== undefined) args.photoUrl = patch.photoUrl;

        try {
          await updatePlayerMut(args);
        } catch (err) {
          if (patch.color === undefined) throw err;
          // Prod Convex may not have `color` until `npx convex deploy`.
          // Retry name (etc.) without color; keep color in a local overlay.
          if (!isUnknownColorArgError(err)) {
            // Still retry once without color — message formats vary by SDK.
            try {
              const { color: _c, ...withoutColor } = args;
              await updatePlayerMut(withoutColor);
              setStoredPlayerColor(playerId, patch.color);
              setColorEpoch((n) => n + 1);
              return;
            } catch {
              throw err;
            }
          }
          const { color, ...withoutColor } = args;
          await updatePlayerMut(withoutColor);
          setStoredPlayerColor(playerId, color!);
          setColorEpoch((n) => n + 1);
          return;
        }
        if (patch.color !== undefined) {
          setStoredPlayerColor(playerId, patch.color);
          setColorEpoch((n) => n + 1);
        }
      },
      deletePlayer: async (playerId) => {
        await removePlayerMut({ playerId: playerId as Id<"players"> });
      },
      uploadPlayerPhoto: async (playerId, blob) => {
        const uploadUrl = await generateUploadUrlMut({});
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": blob.type || "image/jpeg" },
          body: blob,
        });
        if (!result.ok) {
          throw new Error(`Upload failed (${result.status})`);
        }
        const { storageId } = (await result.json()) as {
          storageId: Id<"_storage">;
        };
        await setPhotoFromStorageMut({
          playerId: playerId as Id<"players">,
          storageId,
        });
      },
      createScore: async (input) => {
        const id = await createScoreMut({
          gameId: input.gameId as Id<"games">,
          playedAt: input.playedAt,
          entries: input.entries.map((e) => ({
            playerId: e.playerId as Id<"players">,
            componentScores: e.componentScores,
            instantVictory: e.instantVictory ?? null,
          })),
          notes: input.notes,
          status: input.status,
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
            instantVictory: e.instantVictory ?? null,
          })),
          notes: input.notes,
          status: input.status,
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
      removePlayerMut,
      generateUploadUrlMut,
      setPhotoFromStorageMut,
      createScoreMut,
      updateScoreMut,
      removeScoreMut,
      colorEpoch,
    ],
  );

  const loading =
    gamesRaw === undefined ||
    playersRaw === undefined ||
    scoresRaw === undefined;

  useEffect(() => {
    if (!loading) {
      setWaitedMs(0);
      return;
    }
    const started = Date.now();
    const id = window.setInterval(() => {
      setWaitedMs(Date.now() - started);
    }, 500);
    return () => window.clearInterval(id);
  }, [loading]);

  const stuckConnecting =
    loading &&
    waitedMs > 4000 &&
    !connection.hasEverConnected &&
    connection.connectionRetries > 0;

  return (
    <DataContext.Provider value={apiValue}>
      {stuckConnecting ? (
        <StatusPage title="Can't reach Convex" tone="error">
          <p>
            The app is configured for Convex but never connected
            {connection.connectionRetries
              ? ` (retries: ${connection.connectionRetries})`
              : ""}
            .
          </p>
          <p>
            Confirm <code>VITE_CONVEX_URL</code> matches your{" "}
            <strong>production</strong> deployment (Dashboard → Deployment URL)
            and that you ran <code>npx convex deploy</code>. Then redeploy on
            Vercel if you changed the env var.
          </p>
        </StatusPage>
      ) : loading ? (
        <StatusPage title="Connecting">Connecting to Convex…</StatusPage>
      ) : (
        children
      )}
    </DataContext.Provider>
  );
}
