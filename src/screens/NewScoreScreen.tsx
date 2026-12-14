import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ComponentScoreFields } from "../components/ComponentScoreFields";
import { IconButton } from "../components/IconButton";
import { InstantVictoryBadge } from "../components/InstantVictoryBadge";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { ScoreSaveStatus } from "../components/ScoreSaveStatus";
import { useData } from "../data/DataProvider";
import { useLiveScoreCells } from "../hooks/useLiveScoreCells";
import {
  ensureDraftCreate,
  releaseDraftCreate,
} from "../lib/draftAutosave";
import {
  calendarDateInTimeZone,
  noonEtMs,
  startedAtForDateEdit,
  todayDateInTimeZone,
} from "../lib/dates";
import { finalizeScore } from "../lib/scoring";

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
    const named = ["Calvin", "Jenna"]
      .map((n) => players.find((p) => p.name === n)?._id)
      .filter(Boolean) as string[];
    if (named.length >= 2) {
      return named.slice(0, Math.max(game?.minPlayers ?? 2, 2));
    }
    return players.slice(0, game?.minPlayers ?? 2).map((p) => p._id);
  }, [players, game]);

  const [selected, setSelected] = useState<string[]>(defaults);
  const [playedAt, setPlayedAt] = useState(() => todayDateInTimeZone());
  const [draftId, setDraftId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [extraSaving, setExtraSaving] = useState(0);
  const [newPlayerName, setNewPlayerName] = useState("");

  useEffect(() => {
    setSelected((prev) =>
      prev.join(",") === defaults.join(",") ? prev : defaults,
    );
  }, [defaults]);

  const sessionKey = `new:${gameId ?? "unknown"}`;
  const score = draftId ? getScore(draftId) : undefined;
  const selectedKey = selected.join(",");

  // Create one in-progress draft up front so both phones can open the same
  // History/Log resume link; later edits are per-cell.
  useEffect(() => {
    if (!game || selected.length === 0 || draftId) return;
    const startedAt = Date.now();
    const playedAtTs = noonEtMs(playedAt);
    const entries = selected.map((playerId) => ({
      playerId,
      componentScores: Object.fromEntries(
        game.components.map((c) => [c, 0]),
      ),
      instantVictory: null as string | null,
    }));
    let cancelled = false;
    void ensureDraftCreate(sessionKey, () =>
      createScore({
        gameId: game._id,
        playedAt: playedAtTs,
        startedAt,
        entries,
        status: "in_progress",
      }),
    ).then((id) => {
      if (!cancelled) setDraftId(id);
    });
    return () => {
      cancelled = true;
    };
    // selectedKey: recreate only if roster changes before the draft id exists.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [game?._id, draftId, selectedKey, sessionKey]);

  const {
    displayValues,
    instantByPlayer,
    setComponent,
    focusCell,
    blurCell,
    isHighlighted,
    flushCells,
    cellsBusy,
  } = useLiveScoreCells({
    score,
    components: game?.components ?? [],
    enabled: Boolean(draftId && score && game),
    setScoreComponent,
  });

  // Keep roster in sync without whole-document score RMW from the client.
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
    );
  }, [game, selected, displayValues, instantByPlayer]);

  // Keep the date input aligned if another device changed playedAt.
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
    if (!draftId) return;
    setExtraSaving((n) => n + 1);
    try {
      await setScoreInstantVictory(draftId, playerId, on ? label : null);
    } finally {
      setExtraSaving((n) => Math.max(0, n - 1));
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draftId) return;
    setBusy(true);
    try {
      await flushCells();
      await setScoreStatus(draftId, "completed");
      releaseDraftCreate(sessionKey);
      navigate("/history");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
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
            <section key={playerId} className="score-block">
              <div className="score-block__head">
                <PlayerAvatar
                  name={player.name}
                  photoUrl={player.photoUrl}
                  size={32}
                />
                <strong>{player.name}</strong>
                <span className="score-block__end">
                  <InstantVictoryBadge label={entry.instantVictory} />
                  <span className={isWinner ? "tag tag-win" : "tag"}>
                    Total: {entry.total}
                  </span>
                </span>
              </div>
              {(game.instantVictories?.length ?? 0) > 0 && (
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
              )}
              <ComponentScoreFields
                components={game.components}
                values={displayValues[playerId] ?? {}}
                onChange={(component, n) =>
                  setComponent(playerId, component, n)
                }
                onFocusCell={(component) => focusCell(playerId, component)}
                onBlurCell={blurCell}
                isHighlighted={(component) =>
                  isHighlighted(playerId, component)
                }
              />
            </section>
          );
        })}

        <button
          type="submit"
          className="btn-primary"
          disabled={busy || !draftId}
        >
          {busy ? "Saving…" : "Submit score"}
        </button>
        {draftId && (
          <button
            type="button"
            className="btn-delete-score icon-inline"
            disabled={busy}
            onClick={() => void onDelete()}
          >
            <Trash2 size={16} aria-hidden /> Delete
          </button>
        )}
      </form>
    </div>
  );
}
