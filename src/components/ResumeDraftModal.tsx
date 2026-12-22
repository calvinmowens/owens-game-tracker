import { useEffect, useId, useRef } from "react";
import type { Game, Player, Score } from "../data/types";
import { formatDraftStarted } from "../lib/dates";
import { sortByPlayerDisplayOrder } from "../lib/playerOrder";

type Props = {
  game: Game;
  draft: Score;
  players: Player[];
  onResume: () => void;
  onStartNew: () => void;
  onDismiss: () => void;
};

function draftSubtitle(draft: Score, players: Player[]): string {
  const ordered = sortByPlayerDisplayOrder(draft.entries, (e) =>
    players.find((p) => p._id === e.playerId)?.name,
  );
  const names = ordered
    .map((e) => players.find((p) => p._id === e.playerId)?.name)
    .filter(Boolean)
    .join(", ");
  const when = formatDraftStarted(draft.playedAt);
  return [names || "No players", when].filter(Boolean).join(" · ");
}

/** Shown from Games when the selected title already has an in-progress draft. */
export function ResumeDraftModal({
  game,
  draft,
  players,
  onResume,
  onStartNew,
  onDismiss,
}: Props) {
  const titleId = useId();
  const resumeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    resumeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDismiss]);

  return (
    <div className="modal-root" role="presentation">
      <button
        type="button"
        className="modal-backdrop"
        aria-label="Dismiss"
        onClick={onDismiss}
      />
      <div
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="modal-sheet__title">
          Resume {game.name}?
        </h2>
        <p className="modal-sheet__lede">
          You already have a game in progress for this title.
        </p>
        <p className="modal-sheet__meta">{draftSubtitle(draft, players)}</p>
        <div className="modal-sheet__actions">
          <button
            ref={resumeRef}
            type="button"
            className="btn-primary"
            onClick={onResume}
          >
            Resume game
          </button>
          <button
            type="button"
            className="btn-secondary modal-sheet__secondary"
            onClick={onStartNew}
          >
            Start new game anyway
          </button>
        </div>
      </div>
    </div>
  );
}