import { ArrowLeft, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PlayerScoreBlock } from "../components/PlayerScoreBlock";
import { ScoreSaveStatus } from "../components/ScoreSaveStatus";
import { useData } from "../data/DataProvider";
import { isInProgress } from "../data/types";
import { useLiveScoreCells } from "../hooks/useLiveScoreCells";
import {
  calendarDateInTimeZone,
  noonEtMs,
  startedAtForDateEdit,
} from "../lib/dates";
import {
  IN_PROGRESS_DELETE_DESCRIPTION,
  inProgressDeleteDialogTitle,
} from "../lib/inProgressDeleteDialog";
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
  const [extraSaving, setExtraSaving] = useState(0);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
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
    cellsBusy,
  } = useLiveScoreCells({
    score,
    components: game?.components ?? [],
    enabled: Boolean(score && game),
    setScoreComponent,
  });

  useEffect(() => {
    if (!score) return;
    setPlayedAt(calendarDateInTimeZone(score.playedAt));
  }, [score?._id, score?.playedAt, score]);

  useEffect(() => {
    if (!score) return;
    if (drafting) {
      sawAsDraftRef.current = true;
      setRemoteCompleted(false);
      return;
    }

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
      game.tiebreakerComponents,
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

  const saving = cellsBusy || extraSaving > 0 || busy;

  async function setInstantVictory(playerId: string, label: string, on: boolean) {
    setExtraSaving((n) => n + 1);
    try {
      await setScoreInstantVictory(score!._id, playerId, on ? label : null);
    } finally {
      setExtraSaving((n) => Math.max(0, n - 1));
    }
  }

  async function onPlayedAtChange(next: string) {
    setPlayedAt(next);
    const ts = noonEtMs(next || "1970-01-01");
    const nextStartedAt = startedAtForDateEdit({
      previousPlayedAt: score!.playedAt,
      nextYmd: next || "1970-01-01",
      previousStartedAt: score!.startedAt,
    });
    setExtraSaving((n) => n + 1);
    try {
      await setScorePlayedAt(score!._id, ts, nextStartedAt);
    } finally {
      setExtraSaving((n) => Math.max(0, n - 1));
    }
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

  async function onDelete() {
    setDeleteConfirmOpen(false);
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
          {game.notes ? <p className="lede">{game.notes}</p> : null}
          <ScoreSaveStatus scoreId={score._id} saving={saving} />
        </div>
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
            <PlayerScoreBlock
              key={playerId}
              player={player}
              total={entry.total}
              isWinner={isWinner}
              instantVictory={entry.instantVictory ?? null}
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

        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Saving…" : drafting ? "Submit score" : "Save changes"}
        </button>
        <button
          type="button"
          className="btn-delete-score icon-inline"
          disabled={busy}
          onClick={() => setDeleteConfirmOpen(true)}
        >
          <Trash2 size={16} aria-hidden /> Delete
        </button>
      </form>

      <ConfirmDialog
        open={deleteConfirmOpen}
        title={
          drafting
            ? inProgressDeleteDialogTitle(game.name)
            : `Delete this ${game.name} score?`
        }
        description={
          drafting
            ? IN_PROGRESS_DELETE_DESCRIPTION
            : "This completed score will be removed from Log. This cannot be undone."
        }
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
