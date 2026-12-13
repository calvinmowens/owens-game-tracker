import { Settings, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GameArt } from "../components/GameArt";
import { IconButton } from "../components/IconButton";
import { useData } from "../data/DataProvider";
import {
  formatAvgPlayTime,
  formatPlayerCount,
  isInProgress,
  type Game,
  type Score,
} from "../data/types";

export function LogScreen() {
  const { games, scores, players, mode, deleteScore } = useData();
  const navigate = useNavigate();
  const [pendingGame, setPendingGame] = useState<Game | null>(null);

  const inProgress = useMemo(
    () =>
      [...scores.filter(isInProgress)].sort((a, b) => b.playedAt - a.playedAt),
    [scores],
  );

  function startGame(game: Game) {
    if (inProgress.length > 0) {
      setPendingGame(game);
      return;
    }
    navigate(`/log/${game._id}`);
  }

  function resume(score: Score) {
    setPendingGame(null);
    navigate(`/history/${score._id}/edit`);
  }

  function draftSubtitle(score: Score): string {
    const names = score.entries
      .map((e) => players.find((p) => p._id === e.playerId)?.name)
      .filter(Boolean)
      .join(", ");
    const when = formatDraftTime(score.playedAt);
    return [names || "No players", when].filter(Boolean).join(" · ");
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Owens Game Tracker</p>
          <h1>Log</h1>
        </div>
        <Link
          to="/games"
          className="icon-btn"
          aria-label="Manage games"
          title="Manage games"
        >
          <Settings size={20} strokeWidth={2} aria-hidden />
        </Link>
      </header>

      {mode === "local" && (
        <p className="banner">
          Demo mode (localStorage). Connect Convex to sync across devices —
          see README.
        </p>
      )}

      {inProgress.length > 0 && (
        <section className="log-section">
          <h2 className="log-section__title">In Progress</h2>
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
                      onClick={() => void deleteScore(score._id)}
                    >
                      <Trash2 size={18} aria-hidden />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="log-section">
        <h2 className="log-section__title">New Game</h2>
        {games.length === 0 ? (
          <p className="banner">
            No games yet
            {mode === "convex"
              ? " — from the repo root run `npx convex run seed:seedAll --prod`, then refresh."
              : "."}{" "}
            Or add one under Manage games.
          </p>
        ) : (
          <ul className="game-list">
            {games.map((game) => {
              const time = formatAvgPlayTime(game.avgPlayMinutes);
              return (
                <li key={game._id}>
                  <button
                    type="button"
                    className="game-row game-row--button"
                    onClick={() => startGame(game)}
                  >
                    <GameArt
                      name={game.name}
                      imageUrl={game.imageUrl}
                      accentColor={game.accentColor}
                    />
                    <div className="game-row__meta">
                      <span className="game-row__name">{game.name}</span>
                      <span className="game-row__sub">
                        {[
                          time,
                          formatPlayerCount(game.minPlayers, game.maxPlayers),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    <span className="chevron" aria-hidden>
                      ›
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {pendingGame && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="in-progress-modal-title"
          >
            <h2 id="in-progress-modal-title">Another game is in progress</h2>
            <p className="lede tight">
              You can resume a draft or start {pendingGame.name} anyway — nothing
              is discarded.
            </p>
            <ul className="modal-list">
              {inProgress.map((score) => {
                const game = games.find((g) => g._id === score.gameId);
                return (
                  <li key={score._id}>
                    <button
                      type="button"
                      className="btn-secondary modal-row-btn"
                      onClick={() => resume(score)}
                    >
                      Resume {game?.name ?? "game"}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                const id = pendingGame._id;
                setPendingGame(null);
                navigate(`/log/${id}`);
              }}
            >
              Start new game anyway
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setPendingGame(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function formatDraftTime(ts: number): string {
  const d = new Date(ts);
  return `Started ${d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}
