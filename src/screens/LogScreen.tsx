import { Play, Settings, Trash2 } from "lucide-react";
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
  const { games, scores, mode, deleteScore } = useData();
  const navigate = useNavigate();
  const [pendingGame, setPendingGame] = useState<Game | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const inProgress = useMemo(
    () => scores.filter(isInProgress),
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

  async function onDeleteDraft(id: string) {
    await deleteScore(id);
    setConfirmDeleteId(null);
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Owens Game Tracker</p>
          <h1>Log</h1>
        </div>
        <Link to="/games" className="icon-btn" aria-label="Manage games" title="Manage games">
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
        <section className="in-progress-block">
          <h2 className="section-title">In progress</h2>
          <ul className="game-list">
            {inProgress.map((score) => {
              const game = games.find((g) => g._id === score.gameId);
              return (
                <li key={score._id} className="manage-row">
                  <button
                    type="button"
                    className="game-row game-row--button"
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
                        <span className="badge badge-progress">In progress</span>
                      </span>
                    </div>
                  </button>
                  <div className="manage-actions">
                    <IconButton label="Resume" onClick={() => resume(score)}>
                      <Play size={18} aria-hidden />
                    </IconButton>
                    {confirmDeleteId === score._id ? (
                      <span className="confirm-row">
                        Delete?
                        <button
                          type="button"
                          className="btn-danger-text"
                          onClick={() => onDeleteDraft(score._id)}
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          className="text-link"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          No
                        </button>
                      </span>
                    ) : (
                      <IconButton
                        label="Delete draft"
                        tone="danger"
                        onClick={() => setConfirmDeleteId(score._id)}
                      >
                        <Trash2 size={18} aria-hidden />
                      </IconButton>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <p className="lede">Tap a game to start a new score.</p>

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
                      <Play size={16} aria-hidden />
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
