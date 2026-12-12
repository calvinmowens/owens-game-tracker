import { Link } from "react-router-dom";
import { GameArt } from "../components/GameArt";
import { useData } from "../data/DataProvider";

export function LogScreen() {
  const { games, mode } = useData();

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Score Tracker</p>
          <h1>Log</h1>
        </div>
        <Link to="/games" className="text-link">
          Manage games
        </Link>
      </header>

      {mode === "local" && (
        <p className="banner">
          Demo mode (localStorage). Connect Convex to sync across devices —
          see README.
        </p>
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
          {games.map((game) => (
            <li key={game._id}>
              <Link to={`/log/${game._id}`} className="game-row">
                <GameArt
                  name={game.name}
                  imageUrl={game.imageUrl}
                  accentColor={game.accentColor}
                />
                <div className="game-row__meta">
                  <span className="game-row__name">{game.name}</span>
                  <span className="game-row__sub">
                    {game.components.length} component
                    {game.components.length === 1 ? "" : "s"} ·{" "}
                    {game.minPlayers}–{game.maxPlayers} players
                  </span>
                </div>
                <span className="chevron" aria-hidden>
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
