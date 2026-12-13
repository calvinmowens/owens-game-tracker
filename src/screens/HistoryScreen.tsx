import { Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DateRangeGameFilters } from "../components/DateRangeGameFilters";
import { GameArt } from "../components/GameArt";
import { IconButton } from "../components/IconButton";
import { InstantVictoryBadge } from "../components/InstantVictoryBadge";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { useData } from "../data/DataProvider";
import { isInProgress } from "../data/types";
import { filterScores, type DateRangeKey } from "../lib/analytics";

const PAGE_SIZE = 40;

export function HistoryScreen() {
  const { scores, games, players, deleteScore } = useData();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [range, setRange] = useState<DateRangeKey>("all");
  const [gameFilter, setGameFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(
    () =>
      filterScores(scores, {
        range,
        gameIds: gameFilter === "all" ? null : [gameFilter],
        includeDrafts: true,
      }),
    [scores, range, gameFilter],
  );

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  function onFiltersChange() {
    setVisibleCount(PAGE_SIZE);
  }

  async function onDelete(id: string) {
    await deleteScore(id);
    setConfirmId(null);
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Owens Game Tracker</p>
          <h1>History</h1>
        </div>
      </header>

      {scores.length === 0 ? (
        <p className="lede">No scores yet. Log a game from the Log tab.</p>
      ) : (
        <>
          <div className="filters filters--history">
            <DateRangeGameFilters
              range={range}
              onRangeChange={(r) => {
                onFiltersChange();
                setRange(r);
              }}
              gameFilter={gameFilter}
              onGameFilterChange={(id) => {
                onFiltersChange();
                setGameFilter(id);
              }}
              games={games}
            />
          </div>

          <p className="muted history-count">
            Showing {visible.length} of {filtered.length} games
            {filtered.length !== scores.length
              ? ` (${scores.length} total)`
              : ""}
          </p>

          {filtered.length === 0 ? (
            <p className="lede">No games match these filters.</p>
          ) : (
            <ul className="history-list">
              {visible.map((score) => {
                const game = games.find((g) => g._id === score.gameId);
                const draft = isInProgress(score);
                const playerName = (id: string) =>
                  players.find((x) => x._id === id)?.name ?? "?";
                return (
                  <li key={score._id} className="history-card">
                    <div className="history-card__top">
                      <GameArt
                        name={game?.name ?? "Game"}
                        imageUrl={game?.imageUrl}
                        accentColor={game?.accentColor}
                      />
                      <div>
                        <strong>{game?.name ?? "Unknown game"}</strong>
                        <div className="muted">
                          {draft ? (
                            <span className="badge badge-progress">
                              In progress
                            </span>
                          ) : (
                            new Date(score.playedAt).toLocaleDateString(
                              undefined,
                              {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              },
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    <ul className="history-entries">
                      {score.entries.map((entry) => {
                        const p = players.find(
                          (x) => x._id === entry.playerId,
                        );
                        const won =
                          !draft && score.winnerIds.includes(entry.playerId);
                        return (
                          <li key={entry.playerId}>
                            <PlayerAvatar
                              name={p?.name ?? "?"}
                              photoUrl={p?.photoUrl}
                              size={28}
                            />
                            <span>{playerName(entry.playerId)}</span>
                            <span className={won ? "score-win" : "score-loss"}>
                              {entry.total}
                              {won ? " W" : ""}
                            </span>
                            {won && (
                              <InstantVictoryBadge
                                label={entry.instantVictory}
                              />
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    <div className="history-actions">
                      <Link
                        to={`/history/${score._id}/edit`}
                        className="icon-btn"
                        aria-label={draft ? "Resume" : "Edit"}
                        title={draft ? "Resume" : "Edit"}
                      >
                        <Pencil size={18} aria-hidden />
                      </Link>
                      {confirmId === score._id ? (
                        <span className="confirm-row">
                          Delete?
                          <button
                            type="button"
                            className="btn-danger-text"
                            onClick={() => onDelete(score._id)}
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => setConfirmId(null)}
                          >
                            No
                          </button>
                        </span>
                      ) : (
                        <IconButton
                          label="Delete"
                          tone="danger"
                          onClick={() => setConfirmId(score._id)}
                        >
                          <Trash2 size={18} aria-hidden />
                        </IconButton>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {hasMore ? (
            <button
              type="button"
              className="btn-secondary history-load-more"
              onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            >
              Load more ({filtered.length - visibleCount} remaining)
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}