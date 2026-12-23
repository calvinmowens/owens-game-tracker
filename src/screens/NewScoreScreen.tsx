import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { IconButton } from "../components/IconButton";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { PlayerScoreBlock } from "../components/PlayerScoreBlock";
import { ScoreSaveStatus } from "../components/ScoreSaveStatus";
import { useData } from "../data/DataProvider";
import { useLiveScoreCells } from "../hooks/useLiveScoreCells";
import {
  entriesForNewDraft,
  shouldPersistNewGameDraft,
} from "../lib/deferredDraft";
import { ensureDraftCreate, releaseDraftCreate } from "../lib/draftAutosave";
import {
  calendarDateInTimeZone,
  noonEtMs,
  startedAtForDateEdit,
  todayDateInTimeZone,
} from "../lib/dates";
import {
  IN_PROGRESS_DELETE_DESCRIPTION,
  inProgressDeleteDialogTitle,
} from "../lib/inProgressDeleteDialog";
import { DEFAULT_HOUSEHOLD_PLAYER_NAMES } from "../lib/playerOrder";
import { finalizeScore } from "../lib/scoring";
import type { ScoreValues } from "../lib/scoreCellSync";

export function NewScoreScreen() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const {
    games,
    players,
    getScore,
    createScore,
    deleteScore,
    addPlayer,
    setScoreComponent,
    setScoreInstantVictory,
    setScorePlayedAt,
    setScoreStatus,
    setScorePlayers,
  } = useData();
  const game = games.find((g) => g._id === gameId);

  const defaults = useMemo(() => {
    const named = [...DEFAULT_HOUSEHOLD_PLAYER_NAMES]
      .map((n) => players.find((p) => p.name === n)?._id)
      .filter(Boolean) as string[];
    if (named.length >= 2) {
      return named.slice(0, Math.max(game?.minPlayers ?? 2, 2));
    }
    return players.slice(0, game?.minPlayers ?? 2).map((p) => p._id);
  }, [players, game]);

  const [selected, setSelected] = useState<string[]>(defaults);
  const baselinePlayedAtYmd = useRef(todayDateInTimeZone());
  const [playedAt, setPlayedAt] = useState(() => baselinePlayedAtYmd.current);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [extraSaving, setExtraSaving] = useState(0);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [localInstant, setLocalInstant] = useState<Record<string, string | null>>(
    {},
  );

  const scoreFieldTouchedRef = useRef(false);
  const [meaningfulInput, setMeaningfulInput] = useState(false);
  const persistPromiseRef = useRef<Promise<string | null> | null>(null);

  useEffect(() => {
    setSelected((prev) =>
      prev.join(",") === defaults.join(",") ? prev : defaults,
    );
  }, [defaults]);

  const sessionKey = `new:${gameId ?? "unknown"}`;
  const score = draftId ? getScore(draftId) : undefined;

  const {
    displayValues,
    instantByPlayer: serverInstantByPlayer,
    setComponent: setComponentLive,
    focusCell,
    blurCell,
    isHighlighted,
    flushCells,
    cellsBusy,
  } = useLiveScoreCells({
    score,
    components: game?.components ?? [],
    ephemeralPlayerIds: draftId ? undefined : selected,
    enabled: Boolean(draftId && score && game),
    setScoreComponent,
  });

  const instantByPlayer = useMemo(() => {
    if (draftId) return serverInstantByPlayer;
    const out: Record<string, string | null> = {};
    for (const playerId of selected) {
      out[playerId] = localInstant[playerId] ?? null;
    }
    return out;
  }, [draftId, serverInstantByPlayer, localInstant, selected]);

  const playedAtRef = useRef(playedAt);
  const selectedRef = useRef(selected);
  const displayValuesRef = useRef<ScoreValues>(displayValues);
  const instantByPlayerRef = useRef(instantByPlayer);
  playedAtRef.current = playedAt;
  selectedRef.current = selected;
  displayValuesRef.current = displayValues;
  instantByPlayerRef.current = instantByPlayer;

  const ensurePersistedDraft = useCallback(async (): Promise<string | null> => {
    if (draftId || !game) return draftId;
    if (
      !shouldPersistNewGameDraft({
        baselinePlayedAtYmd: baselinePlayedAtYmd.current,
        playedAtYmd: playedAtRef.current,
        scoreFieldTouched: scoreFieldTouchedRef.current,
        instantByPlayer: instantByPlayerRef.current,
      })
    ) {
      return null;
    }

    if (persistPromiseRef.current) {
      return persistPromiseRef.current;
    }

    const promise = ensureDraftCreate(sessionKey, () => {
      const startedAt = Date.now();
      const playedAtTs = noonEtMs(playedAtRef.current);
      const entries = entriesForNewDraft({
        playerIds: selectedRef.current,
        components: game.components,
        displayValues: displayValuesRef.current,
        instantByPlayer: instantByPlayerRef.current,
      });
      return createScore({
        gameId: game._id,
        playedAt: playedAtTs,
        startedAt,
        entries,
        status: "in_progress",
      });
    })
      .then((id) => {
        setDraftId(id);
        return id;
      })
      .finally(() => {
        persistPromiseRef.current = null;
      });

    persistPromiseRef.current = promise;
    return promise;
  }, [createScore, draftId, game, sessionKey]);

  const onComponentChange = useCallback(
    (playerId: string, component: string, num: number) => {
      scoreFieldTouchedRef.current = true;
      setMeaningfulInput(true);
      displayValuesRef.current = {
        ...displayValuesRef.current,
        [playerId]: {
          ...(displayValuesRef.current[playerId] ?? {}),
          [component]: num,
        },
      };
      setComponentLive(playerId, component, num);
      void ensurePersistedDraft();
    },
    [ensurePersistedDraft, setComponentLive],
  );

  useEffect(() => {
    if (!draftId || !score) return;
    const current = score.entries.map((e) => e.playerId);
    if (
      current.length === selected.length &&
      current.every((id, i) => id === selected[i])
    ) {
      return;
    }
    setExtraSaving((n) => n + 1);
    void setScorePlayers(draftId, selected).finally(() => {
      setExtraSaving((n) => Math.max(0, n - 1));
    });
  }, [draftId, score, selected, setScorePlayers]);

  const draft = useMemo(() => {
    if (!game || selected.length === 0) return null;
    return finalizeScore(
      selected.map((playerId) => ({
        playerId,
        componentScores: Object.fromEntries(
          game.components.map((c) => [c, displayValues[playerId]?.[c] ?? 0]),
        ),
        instantVictory: instantByPlayer[playerId] ?? null,
      })),
      game.winnerRule,
      game.components,
      game.tiebreakerComponents,
    );
  }, [game, selected, displayValues, instantByPlayer]);

  useEffect(() => {
    if (!score) return;
    const ymd = calendarDateInTimeZone(score.playedAt);
    setPlayedAt((prev) => (prev === ymd ? prev : ymd));
  }, [score?.playedAt, score]);

  if (!game || !draft) {
    return (
      <div className="page">
        <p>Game not found.</p>
        <Link to="/">Back</Link>
      </div>
    );
  }

  const canAddMore = selected.length < game.maxPlayers;
  const saving = cellsBusy || extraSaving > 0 || busy;

  function togglePlayer(id: string) {
    setSelected((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= (game?.minPlayers ?? 1)) return prev;
        return prev.filter((x) => x !== id);
      }
      if (!canAddMore) return prev;
      return [...prev, id];
    });
  }

  async function onPlayedAtChange(next: string) {
    setPlayedAt(next);
    if (!draftId) {
      if (next !== baselinePlayedAtYmd.current) {
        setMeaningfulInput(true);
        await ensurePersistedDraft();
      }
      return;
    }
    if (!draftId || !score) return;
    const ts = noonEtMs(next);
    const nextStartedAt = startedAtForDateEdit({
      previousPlayedAt: score.playedAt,
      nextYmd: next,
      previousStartedAt: score.startedAt,
    });
    setExtraSaving((n) => n + 1);
    try {
      await setScorePlayedAt(draftId, ts, nextStartedAt);
    } finally {
      setExtraSaving((n) => Math.max(0, n - 1));
    }
  }

  async function setInstantVictory(playerId: string, label: string, on: boolean) {
    if (!draftId) {
      setMeaningfulInput(true);
      setLocalInstant((prev) => ({
        ...prev,
        [playerId]: on ? label : null,
      }));
      instantByPlayerRef.current = {
        ...instantByPlayerRef.current,
        [playerId]: on ? label : null,
      };
      await ensurePersistedDraft();
      return;
    }
    setExtraSaving((n) => n + 1);
    try {
      await setScoreInstantVictory(draftId, playerId, on ? label : null);
    } finally {
      setExtraSaving((n) => Math.max(0, n - 1));
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const id = draftId ?? (await ensurePersistedDraft());
    if (!id) return;
    setBusy(true);
    try {
      await flushCells();
      await setScoreStatus(id, "completed");
      releaseDraftCreate(sessionKey);
      navigate("/history");
    } finally {
      setBusy(false);
    }
  }

  async function performDelete() {
    setDeleteConfirmOpen(false);
    if (draftId) await deleteScore(draftId);
    releaseDraftCreate(sessionKey);
    navigate("/");
  }

  async function onAddPlayer() {
    const name = newPlayerName.trim();
    if (!name) return;
    const id = await addPlayer(name);
    setNewPlayerName("");
    setSelected((prev) =>
      prev.length < game!.maxPlayers ? [...prev, id] : prev,
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link to="/" className="text-link icon-inline">
            <ArrowLeft size={16} aria-hidden /> Games
          </Link>
          <h1>{game.name}</h1>
          {game.notes ? <p className="lede">{game.notes}</p> : null}
          <ScoreSaveStatus scoreId={draftId} saving={saving} />
        </div>
      </header>

      <form onSubmit={onSubmit} className="score-form">
        <label className="field">
          <span>Date played</span>
          <input
            type="date"
            value={playedAt}
            onChange={(e) => void onPlayedAtChange(e.target.value)}
            required
          />
        </label>

        <fieldset className="fieldset">
          <legend>Players</legend>
          <div className="player-chips">
            {players.map((p) => {
              const on = selected.includes(p._id);
              return (
                <button
                  key={p._id}
                  type="button"
                  className={on ? "chip is-on" : "chip"}
                  onClick={() => togglePlayer(p._id)}
                >
                  <PlayerAvatar name={p.name} photoUrl={p.photoUrl} size={24} />
                  {p.name}
                </button>
              );
            })}
          </div>
          {canAddMore && (
            <div className="inline-add">
              <input
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                placeholder="Add player name"
              />
              <IconButton label="Add player" onClick={onAddPlayer}>
                <Plus size={18} aria-hidden />
              </IconButton>
            </div>
          )}
        </fieldset>

        {selected.map((playerId) => {
          const player = players.find((p) => p._id === playerId)!;
          const entry = draft.entries.find((e) => e.playerId === playerId)!;
          const isWinner = draft.winnerIds.includes(playerId);
          return (
            <PlayerScoreBlock
              key={playerId}
              player={player}
              total={entry.total}
              isWinner={isWinner}
              instantVictory={entry.instantVictory ?? null}
              components={game.components}
              values={displayValues[playerId] ?? {}}
              onChange={(component, n) => onComponentChange(playerId, component, n)}
              onFocusCell={(component) => focusCell(playerId, component)}
              onBlurCell={blurCell}
              isHighlighted={(component) =>
                isHighlighted(playerId, component)
              }
              instantVictoryControls={
                (game.instantVictories?.length ?? 0) > 0 ? (
                  <div className="instant-checks">
                    {game.instantVictories!.map((label) => (
                      <label key={label} className="check-row">
                        <input
                          type="checkbox"
                          checked={instantByPlayer[playerId] === label}
                          onChange={(e) =>
                            void setInstantVictory(
                              playerId,
                              label,
                              e.target.checked,
                            )
                          }
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                ) : undefined
              }
            />
          );
        })}

        {draft.decidingTiebreaker ? (
          <p className="muted tight">
            Tiebreaker: {draft.decidingTiebreaker}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn-primary"
          disabled={busy || (!draftId && !meaningfulInput)}
        >
          {busy ? "Saving…" : "Submit score"}
        </button>
        {draftId && (
          <button
            type="button"
            className="btn-delete-score icon-inline"
            disabled={busy}
            onClick={() => setDeleteConfirmOpen(true)}
          >
            <Trash2 size={16} aria-hidden /> Delete
          </button>
        )}
      </form>

      <ConfirmDialog
        open={deleteConfirmOpen}
        title={inProgressDeleteDialogTitle(game.name)}
        description={IN_PROGRESS_DELETE_DESCRIPTION}
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={() => void performDelete()}
      />
    </div>
  );
}
