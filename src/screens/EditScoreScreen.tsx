import { ArrowLeft, Check, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ComponentScoreFields } from "../components/ComponentScoreFields";
import { IconButton } from "../components/IconButton";
import { InstantVictoryBadge } from "../components/InstantVictoryBadge";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { useData } from "../data/DataProvider";
import { isInProgress } from "../data/types";
import { useLiveScoreCells } from "../hooks/useLiveScoreCells";
import { finalizeScore } from "../lib/scoring";

export function EditScoreScreen() {
  const { scoreId } = useParams();
  const navigate = useNavigate();
  const {
    getScore,
    getGame,
    players,
    deleteScore,
    setScoreComponent,
    setScoreInstantVictory,
    setScorePlayedAt,
    setScoreStatus,
  } = useData();
  const score = getScore(scoreId ?? "");
  const game = score ? getGame(score.gameId) : undefined;
  const drafting = score ? isInProgress(score) : false;

  const [playedAt, setPlayedAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [remoteCompleted, setRemoteCompleted] = useState(false);
  const sawAsDraftRef = useRef(false);

  const {
    displayValues,
    instantByPlayer,
    playerIds: selected,
    setComponent,
    focusCell,
    blurCell,
    isHighlighted,
    flushCells,
  } = useLiveScoreCells({
    score,
    components: game?.components ?? [],
    enabled: Boolean(score && game),
    setScoreComponent,
  });

  useEffect(() => {
    if (!score) return;
    setPlayedAt(new Date(score.playedAt).toISOString().slice(0, 10));
  }, [score?._id, score?.playedAt]);

  useEffect(() => {
    if (!score) return;
    if (drafting) {
      sawAsDraftRef.current = true;
      setRemoteCompleted(false);
      return;
    }
    // Another device submitted while we still had this screen open as a draft.
    if (sawAsDraftRef.current) setRemoteCompleted(true);
  }, [score, drafting]);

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

  if (!score || !game || !draft) {
    return (
      <div className="page">
        <p>Score not found.</p>
        <p className="lede">
          It may have been deleted on another device.
        </p>
        <Link to="/history">Back</Link>
      </div>
    );
  }

  async function setInstantVictory(playerId: string, label: string, on: boolean) {
    await setScoreInstantVictory(score!._id, playerId, on ? label : null);
  }

  async function onPlayedAtChange(next: string) {
    setPlayedAt(next);
    const ts = new Date((next || "1970-01-01") + "T12:00:00").getTime();
    await setScorePlayedAt(score!._id, ts);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await flushCells();
      await setScoreStatus(score!._id, "completed");
      navigate("/history");
    } finally {
      setBusy(false);
    }
  }

  async function onSaveAndExit() {
    setBusy(true);
    try {
      await flushCells();
      await setScoreStatus(score!._id, "in_progress");
      navigate("/in-progress");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    await deleteScore(score!._id);
    navigate(drafting ? "/in-progress" : "/history");
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link
            to={drafting ? "/in-progress" : "/history"}
            className="text-link icon-inline"
          >
            <ArrowLeft size={16} aria-hidden />{" "}
            {drafting ? "In progress" : "Log"}
          </Link>
          <h1>
            {drafting ? "Resume" : "Edit"} {game.name}
          </h1>
          {drafting && (
            <p className="muted tight">Live · updates on every device</p>
          )}
        </div>
        {drafting ? (
          <IconButton
            label="Delete draft"
            tone="danger"
            onClick={() => void onDelete()}
          >
            <Trash2 size={18} aria-hidden />
          </IconButton>
        ) : confirmDelete ? (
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

      {remoteCompleted && (
        <p className="banner">
          This game was submitted on another device. You can still edit the
          completed score below.
        </p>
      )}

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
                    Total {entry.total}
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

        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Saving…" : drafting ? "Submit score" : "Save changes"}
        </button>
        {drafting && (
          <button
            type="button"
            className="btn-secondary icon-inline"
            disabled={busy}
            onClick={() => void onSaveAndExit()}
          >
            <Check size={16} aria-hidden /> Save and exit
          </button>
        )}
      </form>
    </div>
  );
}
