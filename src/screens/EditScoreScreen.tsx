import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useData } from "../data/DataProvider";
import { finalizeScore } from "../lib/scoring";

export function EditScoreScreen() {
  const { scoreId } = useParams();
  const navigate = useNavigate();
  const { getScore, getGame, players, updateScore } = useData();
  const score = getScore(scoreId ?? "");
  const game = score ? getGame(score.gameId) : undefined;

  const initialValues = useMemo(() => {
    const map: Record<string, Record<string, number>> = {};
    if (!score) return map;
    for (const entry of score.entries) {
      map[entry.playerId] = { ...entry.componentScores };
    }
    return map;
  }, [score]);

  const [playedAt, setPlayedAt] = useState(() =>
    score
      ? new Date(score.playedAt).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  );
  const [values, setValues] = useState(initialValues);
  const [busy, setBusy] = useState(false);

  if (!score || !game) {
    return (
      <div className="page">
        <p>Score not found.</p>
        <Link to="/history">Back</Link>
      </div>
    );
  }

  const selected = score.entries.map((e) => e.playerId);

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
      await updateScore(score!._id, {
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

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link to="/history" className="text-link">
            ← History
          </Link>
          <h1>Edit {game.name}</h1>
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

        {selected.map((playerId) => {
          const player = players.find((p) => p._id === playerId)!;
          const entry = draft.entries.find((e) => e.playerId === playerId)!;
          const isWinner = draft.winnerIds.includes(playerId);
          return (
            <section key={playerId} className="score-block">
              <div className="score-block__head">
                <strong>{player.name}</strong>
                <span className={isWinner ? "tag tag-win" : "tag"}>
                  Total {entry.total}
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
          {busy ? "Saving…" : "Save changes"}
        </button>
      </form>
    </div>
  );
}
