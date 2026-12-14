import { useNavigate } from "react-router-dom";
import { APP_DISPLAY_NAME } from "../brand";
import { GameArt } from "../components/GameArt";
import { useData } from "../data/DataProvider";
import { formatAvgPlayTime, formatPlayerCount } from "../data/types";

/** Catalog of games — start scoring a new play from here. */
export function GamesScreen() {
  const { games, mode } = useData();
  const navigate = useNavigate();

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
                  onClick={() => navigate(`/log/${game._id}`)}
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
    </div>
  );
}
