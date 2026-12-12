import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { GameArt } from "../components/GameArt";
import { useData } from "../data/DataProvider";
import type { Game, GameInput, WinnerRule } from "../data/types";

const emptyForm = (): GameInput => ({
  name: "",
  components: [""],
  minPlayers: 2,
  maxPlayers: 4,
  winnerRule: "highest",
  notes: "",
});

export function ManageGamesScreen() {
  const { games, createGame, updateGame, deleteGame, players, updatePlayer } =
    useData();
  const [editing, setEditing] = useState<Game | null>(null);
  const [form, setForm] = useState<GameInput>(emptyForm());
  const [showForm, setShowForm] = useState(false);

  function startCreate() {
    setEditing(null);
    setForm(emptyForm());
    setShowForm(true);
  }

  function startEdit(game: Game) {
    setEditing(game);
    setForm({
      name: game.name,
      components: [...game.components],
      minPlayers: game.minPlayers,
      maxPlayers: game.maxPlayers,
      winnerRule: game.winnerRule,
      notes: game.notes ?? "",
      imageUrl: game.imageUrl,
      accentColor: game.accentColor,
    });
    setShowForm(true);
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    const cleaned: GameInput = {
      ...form,
      name: form.name.trim(),
      components: form.components.map((c) => c.trim()).filter(Boolean),
      notes: form.notes?.trim() || undefined,
    };
    if (!cleaned.name || cleaned.components.length === 0) return;

    if (editing) {
      await updateGame(editing._id, cleaned);
    } else {
      await createGame(cleaned);
    }
    setShowForm(false);
    setEditing(null);
  }

  async function onPhotoChange(
    playerId: string,
    file: File | null,
  ): Promise<void> {
    if (!file) return;
    // Local demo: store as data URL. With Convex, use generateUploadUrl + storage.
    const dataUrl = await readAsDataUrl(file);
    await updatePlayer(playerId, { photoUrl: dataUrl });
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link to="/" className="text-link">
            ← Log
          </Link>
          <h1>Manage games</h1>
        </div>
        <button type="button" className="btn-secondary" onClick={startCreate}>
          Add game
        </button>
      </header>

      {showForm && (
        <form className="panel score-form" onSubmit={onSave}>
          <h2>{editing ? "Edit game" : "New game"}</h2>
          <label className="field">
            <span>Name</span>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <div className="component-grid">
            <label className="field">
              <span>Min players</span>
              <input
                type="number"
                min={1}
                value={form.minPlayers}
                onChange={(e) =>
                  setForm({ ...form, minPlayers: Number(e.target.value) || 1 })
                }
              />
            </label>
            <label className="field">
              <span>Max players</span>
              <input
                type="number"
                min={1}
                value={form.maxPlayers}
                onChange={(e) =>
                  setForm({ ...form, maxPlayers: Number(e.target.value) || 1 })
                }
              />
            </label>
            <label className="field">
              <span>Winner</span>
              <select
                value={form.winnerRule}
                onChange={(e) =>
                  setForm({
                    ...form,
                    winnerRule: e.target.value as WinnerRule,
                  })
                }
              >
                <option value="highest">Highest total</option>
                <option value="lowest">Lowest total</option>
              </select>
            </label>
          </div>

          <fieldset className="fieldset">
            <legend>Scoring components</legend>
            {form.components.map((c, i) => (
              <div key={i} className="inline-add">
                <input
                  value={c}
                  onChange={(e) => {
                    const next = [...form.components];
                    next[i] = e.target.value;
                    setForm({ ...form, components: next });
                  }}
                  placeholder={`Component ${i + 1}`}
                  required
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setForm({
                      ...form,
                      components: form.components.filter((_, j) => j !== i),
                    })
                  }
                  disabled={form.components.length <= 1}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="text-link"
              onClick={() =>
                setForm({ ...form, components: [...form.components, ""] })
              }
            >
              + Add component
            </button>
          </fieldset>

          <label className="field">
            <span>Notes (optional)</span>
            <textarea
              rows={3}
              value={form.notes ?? ""}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>

          <div className="history-actions">
            <button type="submit" className="btn-primary">
              Save game
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <ul className="game-list">
        {games.map((game) => (
          <li key={game._id} className="manage-row">
            <GameArt
              name={game.name}
              imageUrl={game.imageUrl}
              accentColor={game.accentColor}
            />
            <div className="game-row__meta">
              <span className="game-row__name">{game.name}</span>
              <span className="game-row__sub">
                {game.components.join(" · ")}
              </span>
            </div>
            <div className="manage-actions">
              <button
                type="button"
                className="text-link"
                onClick={() => startEdit(game)}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn-danger-text"
                onClick={() => {
                  if (
                    confirm(
                      `Delete ${game.name}? Related scores will be removed.`,
                    )
                  ) {
                    void deleteGame(game._id);
                  }
                }}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      <section className="panel">
        <h2>Players</h2>
        <p className="lede tight">
          Upload a photo (stored locally in demo mode; Convex file storage when
          connected).
        </p>
        <ul className="player-manage">
          {players.map((p) => (
            <li key={p._id}>
              <strong>{p.name}</strong>
              <label className="file-label">
                Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    void onPhotoChange(p._id, e.target.files?.[0] ?? null)
                  }
                />
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
