import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { useData } from "../data/DataProvider";
import { finalizeScore } from "../lib/scoring";

export function NewScoreScreen() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { games, players, createScore, addPlayer } = useData();
  const game = games.find((g) => g._id === gameId);

  const defaults = useMemo(() => {
    const named = ["Calvin", "Jenna"]
      .map((n) => players.find((p) => p.name === n)?._id)
      .filter(Boolean) as string[];
    if (named.length >= 2) return named.slice(0, Math.max(game?.minPlayers ?? 2, 2));
    return players.slice(0, game?.minPlayers ?? 2).map((p) => p._id);
  }, [players, game]);

  const [selected, setSelected] = useState<string[]>(defaults);
  const [playedAt, setPlayedAt] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [values, setValues] = useState<Record<string, Record<string, number>>>(
    {},
  );
  const [busy, setBusy] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState("");

  if (!game) {
    return (
      <div className="page">
        <p>Game not found.</p>
        <Link to="/">Back</Link>
      </div>
    );
  }

  const canAddMore = selected.length < game.maxPlayers;

  function togglePlayer(id: string) {
    setSelected((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= (game?.minPlayers ?? 1)) return prev;
        return prev.filter((x) => x !== id);
      }
      if (!canAddMore) return prev;
      return [...prev, id];
    });
  }

  function setComponent(playerId: string, component: string, raw: string) {
    const num = raw === "" || raw === "-" ? 0 : Number(raw);
    setValues((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] ?? {}),
        [component]: Number.isFinite(num) ? num : 0,
      },
    }));
  }

  const draft = finalizeScore(
    selected.map((playerId) => ({
      playerId,
      componentScores: Object.fromEntries(
        game.components.map((c) => [c, values[playerId]?.[c] ?? 0]),
      ),
    })),
    game.winnerRule,
    game.components,
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await createScore({
        gameId: game!._id,
        playedAt: new Date(playedAt + "T12:00:00").getTime(),
        entries: draft.entries.map(({ playerId, componentScores }) => ({
          playerId,
          componentScores,
        })),
      });
      navigate("/history");
    } finally {
      setBusy(false);
    }
  }

  async function onAddPlayer() {
    const name = newPlayerName.trim();
    if (!name) return;
    const id = await addPlayer(name);
    setNewPlayerName("");
    setSelected((prev) =>
      prev.length < game!.maxPlayers ? [...prev, id] : prev,
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link to="/" className="text-link">
            ← Games
          </Link>
          <h1>{game.name}</h1>
        </div>
      </header>

      <form onSubmit={onSubmit} className="score-form">
        <label className="field">
          <span>Date played</span>
          <input
            type="date"
            value={playedAt}
            onChange={(e) => setPlayedAt(e.target.value)}
            required
          />
        </label>

        <fieldset className="fieldset">
          <legend>Players</legend>
          <div className="player-chips">
            {players.map((p) => {
              const on = selected.includes(p._id);
              return (
                <button
                  key={p._id}
                  type="button"
                  className={on ? "chip is-on" : "chip"}
                  onClick={() => togglePlayer(p._id)}
                >
                  <PlayerAvatar name={p.name} photoUrl={p.photoUrl} size={24} />
                  {p.name}
                </button>
              );
            })}
          </div>
          {canAddMore && (
            <div className="inline-add">
              <input
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                placeholder="Add player name"
              />
              <button type="button" className="btn-secondary" onClick={onAddPlayer}>
                Add
              </button>
            </div>
          )}
        </fieldset>

        {selected.map((playerId) => {
          const player = players.find((p) => p._id === playerId)!;
          const entry = draft.entries.find((e) => e.playerId === playerId)!;
          const isWinner = draft.winnerIds.includes(playerId);
          return (
            <section key={playerId} className="score-block">
              <div className="score-block__head">
                <PlayerAvatar
                  name={player.name}
                  photoUrl={player.photoUrl}
                  size={32}
                />
                <strong>{player.name}</strong>
                <span className={isWinner ? "tag tag-win" : "tag"}>
                  Total {entry.total}
                  {isWinner ? " · winning" : ""}
                </span>
              </div>
              <div className="component-grid">
                {game.components.map((component) => (
                  <label key={component} className="field">
                    <span>{component}</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={values[playerId]?.[component] ?? 0}
                      onChange={(e) =>
                        setComponent(playerId, component, e.target.value)
                      }
                    />
                  </label>
                ))}
              </div>
            </section>
          );
        })}

        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Submit score"}
        </button>
      </form>
    </div>
  );
}
