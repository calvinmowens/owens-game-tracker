import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { APP_DISPLAY_NAME } from "../brand";
import { GameArt } from "../components/GameArt";
import { ResumeDraftModal } from "../components/ResumeDraftModal";
import { useData } from "../data/DataProvider";
import { formatAvgPlayTime, formatPlayerCount } from "../data/types";
import { findLatestInProgressForGame } from "../lib/inProgressForGame";

/** Catalog of games — start scoring a new play from here. */
export function GamesScreen() {
  const { games, players, scores, mode } = useData();
  const navigate = useNavigate();
  const [resumePromptGameId, setResumePromptGameId] = useState<string | null>(
    null,
  );

  const resumePromptGame = useMemo(
    () => games.find((g) => g._id === resumePromptGameId),
    [games, resumePromptGameId],
  );
  const resumePromptDraft = useMemo(
    () =>
      resumePromptGameId
        ? findLatestInProgressForGame(scores, resumePromptGameId)
        : undefined,
    [scores, resumePromptGameId],
  );

  function startNewScore(gameId: string) {
    setResumePromptGameId(null);
    navigate(`/log/${gameId}`);
  }

  function onGameTap(gameId: string) {
    const draft = findLatestInProgressForGame(scores, gameId);
    if (draft) {
      setResumePromptGameId(gameId);
      return;
    }
    startNewScore(gameId);
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{APP_DISPLAY_NAME}</p>
          <h1>Games</h1>
        </div>
      </header>

      {mode === "local" && (
        <p className="banner">
          Demo mode (localStorage). Connect Convex to sync across devices —
          see README.
        </p>
      )}

      {games.length === 0 ? (
        <p className="banner">
          No games yet
          {mode === "convex"
            ? " — from the repo root run `npx convex run seed:seedAll --prod`, then refresh."
            : "."}{" "}
          Or add one under Settings.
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
                  onClick={() => onGameTap(game._id)}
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

      {resumePromptGame && resumePromptDraft ? (
        <ResumeDraftModal
          game={resumePromptGame}
          draft={resumePromptDraft}
          players={players}
          onResume={() => {
            setResumePromptGameId(null);
            navigate(`/history/${resumePromptDraft._id}/edit`);
          }}
          onStartNew={() => startNewScore(resumePromptGame._id)}
          onDismiss={() => setResumePromptGameId(null)}
        />
      ) : null}
    </div>
  );
}
