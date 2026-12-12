import { useState } from "react";
import { Link } from "react-router-dom";
import { GameArt } from "../components/GameArt";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { useData } from "../data/DataProvider";
import { playerName } from "../lib/analytics";

export function HistoryScreen() {
  const { scores, games, players, deleteScore } = useData();
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function onDelete(id: string) {
    await deleteScore(id);
    setConfirmId(null);
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Past plays</p>
          <h1>History</h1>
        </div>
      </header>

      {scores.length === 0 ? (
        <p className="lede">No scores yet. Log a game from the Log tab.</p>
      ) : (
        <ul className="history-list">
          {scores.map((score) => {
            const game = games.find((g) => g._id === score.gameId);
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
                      {new Date(score.playedAt).toLocaleDateString(undefined, {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                </div>

                <ul className="history-entries">
                  {score.entries.map((entry) => {
                    const p = players.find((x) => x._id === entry.playerId);
                    const won = score.winnerIds.includes(entry.playerId);
                    return (
                      <li key={entry.playerId}>
                        <PlayerAvatar
                          name={p?.name ?? "?"}
                          photoUrl={p?.photoUrl}
                          size={28}
                        />
                        <span>{playerName(players, entry.playerId)}</span>
                        <span className={won ? "score-win" : "score-loss"}>
                          {entry.total}
                          {won ? " W" : ""}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="history-actions">
                  <Link to={`/history/${score._id}/edit`} className="text-link">
                    Edit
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
                    <button
                      type="button"
                      className="btn-danger-text"
                      onClick={() => setConfirmId(score._id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
