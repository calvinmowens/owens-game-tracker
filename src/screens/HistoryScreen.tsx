import { Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { APP_DISPLAY_NAME } from "../brand";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DateRangeGameFilters } from "../components/DateRangeGameFilters";
import { GameArt } from "../components/GameArt";
import { IconButton } from "../components/IconButton";
import { HistoryEntries } from "../components/HistoryEntries";
import { useData } from "../data/DataProvider";
import { isCompleted, isInProgress } from "../data/types";
import { filterScores, type DateRangeKey } from "../lib/analytics";
import { finalizeScore } from "../lib/scoring";
import { formatHistoryDate } from "../lib/dates";
import { sortByPlayerDisplayOrder } from "../lib/playerOrder";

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

        includeDrafts: false,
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
          <p className="eyebrow">{APP_DISPLAY_NAME}</p>
          <h1>Log</h1>
        </div>
      </header>

      {filtered.length === 0 ? (
        <p className="lede">
          {scores.some(isCompleted)
            ? "No scores match these filters."
            : "No completed scores yet. Start a game from the Games tab."}
        </p>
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
                const decidingTiebreaker =
                  !draft && game
                    ? finalizeScore(
                        score.entries,
                        game.winnerRule,
                        game.components,
                        game.tiebreakerComponents,
                      ).decidingTiebreaker
                    : null;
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
                            formatHistoryDate(score.playedAt)
                          )}
                        </div>
                      </div>
                    </div>

                    <HistoryEntries
                      entries={sortByPlayerDisplayOrder(
                        score.entries,
                        (entry) =>
                          players.find((x) => x._id === entry.playerId)?.name,
                      ).map((entry) => {
                        const p = players.find(
                          (x) => x._id === entry.playerId,
                        );
                        return {
                          playerId: entry.playerId,
                          name: playerName(entry.playerId),
                          photoUrl: p?.photoUrl,
                          total: entry.total,
                          won:
                            !draft &&
                            score.winnerIds.includes(entry.playerId),
                          instantVictory: entry.instantVictory,
                        };
                      })}
                    />
                    {decidingTiebreaker ? (
                      <p className="muted tight history-tiebreaker">
                        Tiebreaker: {decidingTiebreaker}
                      </p>
                    ) : null}

                    <div className="history-actions">
                      <Link
                        to={`/history/${score._id}/edit`}
                        className="icon-btn"
                        aria-label={draft ? "Resume" : "Edit"}
                        title={draft ? "Resume" : "Edit"}
                      >
                        <Pencil size={18} aria-hidden />
                      </Link>
                      <IconButton
                        label="Delete"
                        tone="danger"
                        onClick={() => setConfirmId(score._id)}
                      >
                        <Trash2 size={18} aria-hidden />
                      </IconButton>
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

      <ConfirmDialog
        open={confirmId !== null}
        title="Delete this score?"
        description="This completed score will be removed from Log. This cannot be undone."
        onCancel={() => setConfirmId(null)}
        onConfirm={() => {
          if (confirmId) void onDelete(confirmId);
        }}
      />
    </div>
  );
}
