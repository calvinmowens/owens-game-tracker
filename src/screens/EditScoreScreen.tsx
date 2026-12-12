import { ArrowLeft, Check, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { IconButton } from "../components/IconButton";
import { InstantVictoryBadge } from "../components/InstantVictoryBadge";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { ScoreNumberInput } from "../components/ScoreNumberInput";
import { useData } from "../data/DataProvider";
import { isInProgress } from "../data/types";
import { finalizeScore } from "../lib/scoring";

export function EditScoreScreen() {
  const { scoreId } = useParams();
  const navigate = useNavigate();
  const { getScore, getGame, players, updateScore, deleteScore } = useData();
  const score = getScore(scoreId ?? "");
  const game = score ? getGame(score.gameId) : undefined;
  const drafting = score ? isInProgress(score) : false;

  const initialValues = useMemo(() => {
    const map: Record<string, Record<string, number | undefined>> = {};
    if (!score) return map;
    for (const entry of score.entries) {
      map[entry.playerId] = { ...entry.componentScores };
    }
    return map;
  }, [score]);

  const initialInstant = useMemo(() => {
    const map: Record<string, string | null> = {};
    if (!score) return map;
    for (const entry of score.entries) {
      map[entry.playerId] = entry.instantVictory ?? null;
    }
    return map;
  }, [score]);

  const [playedAt, setPlayedAt] = useState(() =>
    score
      ? new Date(score.playedAt).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  );
  const [values, setValues] = useState(initialValues);
  const [instantByPlayer, setInstantByPlayer] = useState(initialInstant);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveHint, setSaveHint] = useState<string | null>(null);

  useEffect(() => {
    setValues(initialValues);
    setInstantByPlayer(initialInstant);
  }, [initialValues, initialInstant]);

  if (!score || !game) {
    return (
      <div className="page">
        <p>Score not found.</p>
        <Link to="/history">Back</Link>
      </div>
    );
  }

  const selected = score.entries.map((e) => e.playerId);

  function setComponent(playerId: string, component: string, num: number) {
    setValues((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] ?? {}),
        [component]: num,
      },
    }));
  }

  function setInstantVictory(playerId: string, label: string, on: boolean) {
    setInstantByPlayer((prev) => {
      const next: Record<string, string | null> = { ...prev };
      if (!on) {
        if (next[playerId] === label) next[playerId] = null;
        return next;
      }
      for (const id of Object.keys(next)) next[id] = null;
      next[playerId] = label;
      return next;
    });
  }

  const draft = finalizeScore(
    selected.map((playerId) => ({
      playerId,
      componentScores: Object.fromEntries(
        game.components.map((c) => [c, values[playerId]?.[c] ?? 0]),
      ),
      instantVictory: instantByPlayer[playerId] ?? null,
    })),
    game.winnerRule,
    game.components,
  );

  const payload = useMemo(
    () => ({
      gameId: game._id,
      playedAt: new Date(playedAt + "T12:00:00").getTime(),
      entries: draft.entries.map(
        ({ playerId, componentScores, instantVictory }) => ({
          playerId,
          componentScores,
          instantVictory: instantVictory ?? null,
        }),
      ),
    }),
    [game._id, playedAt, draft.entries],
  );

  // Autosave while in progress.
  useEffect(() => {
    if (!drafting) return;
    let cancelled = false;
    const t = window.setTimeout(async () => {
      setSaveHint("Saving…");
      try {
        await updateScore(score._id, { ...payload, status: "in_progress" });
        if (!cancelled) setSaveHint("Saved");
      } catch {
        if (!cancelled) setSaveHint("Save failed");
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [drafting, payload, score._id, updateScore]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await updateScore(score!._id, { ...payload, status: "completed" });
      navigate("/history");
    } finally {
      setBusy(false);
    }
  }

  async function onSaveAndExit() {
    setBusy(true);
    try {
      await updateScore(score!._id, { ...payload, status: "in_progress" });
      navigate("/");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    await deleteScore(score!._id);
    navigate(drafting ? "/" : "/history");
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link
            to={drafting ? "/" : "/history"}
            className="text-link icon-inline"
          >
            <ArrowLeft size={16} aria-hidden />{" "}
            {drafting ? "Games" : "History"}
          </Link>
          <h1>
            {drafting ? "Resume" : "Edit"} {game.name}
          </h1>
          {drafting && saveHint && (
            <p className="muted tight">{saveHint} · draft</p>
          )}
        </div>
        {confirmDelete ? (
          <span className="confirm-row">
            Delete?
            <button type="button" className="btn-danger-text" onClick={onDelete}>
              Yes
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => setConfirmDelete(false)}
            >
              No
            </button>
          </span>
        ) : (
          <IconButton
            label="Delete"
            tone="danger"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={18} aria-hidden />
          </IconButton>
        )}
      </header>

      <form onSubmit={onSubmit} className="score-form">
        <label className="field">
          <span>Date played</span>
          <input
            type="date"
            value={playedAt}
            onChange={(e) => setPlayedAt(e.target.value)}
            required
          />
        </label>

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
                <span className={isWinner ? "tag tag-win" : "tag"}>
                  Total {entry.total}
                </span>
                <InstantVictoryBadge label={entry.instantVictory} />
              </div>
              {(game.instantVictories?.length ?? 0) > 0 && (
                <div className="instant-checks">
                  {game.instantVictories!.map((label) => (
                    <label key={label} className="check-row">
                      <input
                        type="checkbox"
                        checked={instantByPlayer[playerId] === label}
                        onChange={(e) =>
                          setInstantVictory(playerId, label, e.target.checked)
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}
              <div className="component-grid">
                {game.components.map((component) => (
                  <label key={component} className="field">
                    <span>{component}</span>
                    <ScoreNumberInput
                      value={values[playerId]?.[component]}
                      onValueChange={(n) =>
                        setComponent(playerId, component, n)
                      }
                    />
                  </label>
                ))}
              </div>
            </section>
          );
        })}

        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Saving…" : drafting ? "Submit score" : "Save changes"}
        </button>
        {drafting && (
          <button
            type="button"
            className="btn-secondary icon-inline"
            disabled={busy}
            onClick={onSaveAndExit}
          >
            <Check size={16} aria-hidden /> Save and exit
          </button>
        )}
      </form>
    </div>
  );
}
