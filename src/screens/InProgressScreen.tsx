import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { APP_DISPLAY_NAME } from "../brand";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { GameArt } from "../components/GameArt";
import { IconButton } from "../components/IconButton";
import { useData } from "../data/DataProvider";
import { isInProgress, type Score } from "../data/types";
import { formatDraftStarted, sortScoresByDatetime } from "../lib/dates";
import {
  IN_PROGRESS_DELETE_DESCRIPTION,
  inProgressDeleteDialogTitle,
} from "../lib/inProgressDeleteDialog";

export function InProgressScreen() {
  const { games, scores, players, deleteScore } = useData();
  const navigate = useNavigate();
  const [pendingDelete, setPendingDelete] = useState<Score | null>(null);

  const inProgress = useMemo(
    () =>
      sortScoresByDatetime(scores.filter(isInProgress)),
    [scores],
  );

  function resume(score: Score) {
    navigate(`/history/${score._id}/edit`);
  }

  function draftSubtitle(score: Score): string {
    const names = score.entries
      .map((e) => players.find((p) => p._id === e.playerId)?.name)
      .filter(Boolean)
      .join(", ");
    const when = formatDraftStarted(score.playedAt);
    return [names || "No players", when].filter(Boolean).join(" · ");
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{APP_DISPLAY_NAME}</p>
          <h1>In progress</h1>
        </div>
      </header>

      {inProgress.length === 0 ? (
        <p className="lede">
          No games in progress. Start one from the{" "}
          <Link to="/" className="text-link">
            Games
          </Link>{" "}
          tab.
        </p>
      ) : (
        <ul className="game-list">
          {inProgress.map((score) => {
            const game = games.find((g) => g._id === score.gameId);
            return (
              <li key={score._id}>
                <div className="game-row game-row--split">
                  <button
                    type="button"
                    className="game-row__main"
                    onClick={() => resume(score)}
                  >
                    <GameArt
                      name={game?.name ?? "Game"}
                      imageUrl={game?.imageUrl}
                      accentColor={game?.accentColor}
                    />
                    <div className="game-row__meta">
                      <span className="game-row__name">
                        {game?.name ?? "Unknown game"}
                      </span>
                      <span className="game-row__sub">
                        {draftSubtitle(score)}
                      </span>
                    </div>
                  </button>
                  <IconButton
                    label="Delete draft"
                    tone="danger"
                    onClick={() => setPendingDelete(score)}
                  >
                    <Trash2 size={18} aria-hidden />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={inProgressDeleteDialogTitle(
          games.find((g) => g._id === pendingDelete?.gameId)?.name ?? "game",
        )}
        description={IN_PROGRESS_DELETE_DESCRIPTION}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) void deleteScore(pendingDelete._id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
