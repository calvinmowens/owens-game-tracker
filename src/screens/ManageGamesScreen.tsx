import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { GameArt } from "../components/GameArt";
import { IconButton } from "../components/IconButton";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { useData } from "../data/DataProvider";
import {
  formatAvgPlayTime,
  formatPlayerCount,
  type Game,
  type GameInput,
  type WinnerRule,
} from "../data/types";

const emptyForm = (): GameInput => ({
  name: "",
  components: [""],
  minPlayers: 2,
  maxPlayers: 4,
  winnerRule: "highest",
  notes: "",
  avgPlayMinutes: undefined,
  instantVictories: [],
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
      avgPlayMinutes: game.avgPlayMinutes,
      instantVictories: [...(game.instantVictories ?? [])],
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
      avgPlayMinutes:
        form.avgPlayMinutes && form.avgPlayMinutes > 0
          ? Math.round(form.avgPlayMinutes)
          : undefined,
      instantVictories: (form.instantVictories ?? [])
        .map((s) => s.trim())
        .filter(Boolean),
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
    const dataUrl = await readAsDataUrl(file);
    await updatePlayer(playerId, { photoUrl: dataUrl });
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link to="/" className="text-link icon-inline">
            <ArrowLeft size={16} aria-hidden /> Log
          </Link>
          <h1>Manage games</h1>
        </div>
        <IconButton label="Add game" onClick={startCreate}>
          <Plus size={20} aria-hidden />
        </IconButton>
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
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={form.minPlayers}
                onChange={(e) => {
                  const n = Number(e.target.value.replace(/\D/g, ""));
                  setForm({ ...form, minPlayers: n || 1 });
                }}
              />
            </label>
            <label className="field">
              <span>Max players</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={form.maxPlayers}
                onChange={(e) => {
                  const n = Number(e.target.value.replace(/\D/g, ""));
                  setForm({ ...form, maxPlayers: n || 1 });
                }}
              />
            </label>
            <label className="field">
              <span>Avg play time (minutes)</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="e.g. 45"
                value={form.avgPlayMinutes ?? ""}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  setForm({
                    ...form,
                    avgPlayMinutes: raw === "" ? undefined : Number(raw),
                  });
                }}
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
                <IconButton
                  label="Remove component"
                  tone="danger"
                  disabled={form.components.length <= 1}
                  onClick={() =>
                    setForm({
                      ...form,
                      components: form.components.filter((_, j) => j !== i),
                    })
                  }
                >
                  <Trash2 size={16} aria-hidden />
                </IconButton>
              </div>
            ))}
            <button
              type="button"
              className="text-link icon-inline"
              onClick={() =>
                setForm({ ...form, components: [...form.components, ""] })
              }
            >
              <Plus size={14} aria-hidden /> Add component
            </button>
          </fieldset>

          <label className="field">
            <span>Instant victories (optional, one per line)</span>
            <textarea
              rows={2}
              placeholder={"Military victory\nScience victory"}
              value={(form.instantVictories ?? []).join("\n")}
              onChange={(e) =>
                setForm({
                  ...form,
                  instantVictories: e.target.value.split("\n"),
                })
              }
            />
          </label>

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
        {games.map((game) => {
          const time = formatAvgPlayTime(game.avgPlayMinutes);
          return (
            <li key={game._id} className="manage-row">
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
              <div className="manage-actions">
                <IconButton label="Edit" onClick={() => startEdit(game)}>
                  <Pencil size={18} aria-hidden />
                </IconButton>
                <IconButton
                  label="Delete"
                  tone="danger"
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
                  <Trash2 size={18} aria-hidden />
                </IconButton>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="panel">
        <h2>Players</h2>
        <p className="lede tight">
          Seeded photos for Calvin & Jenna ship in the repo. You can replace a
          photo here (demo stores a data URL; Convex uses the photoUrl field).
        </p>
        <ul className="player-manage">
          {players.map((p) => (
            <li key={p._id} className="player-manage__row">
              <PlayerAvatar name={p.name} photoUrl={p.photoUrl} size={40} />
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
