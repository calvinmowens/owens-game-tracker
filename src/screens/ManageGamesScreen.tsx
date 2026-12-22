import { ArrowLeft, Camera, Pencil, Plus, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ColorPicker } from "../components/ColorPicker";
import { GameArt } from "../components/GameArt";
import { IconButton } from "../components/IconButton";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { useData } from "../data/DataProvider";
import {
  formatAvgPlayTime,
  formatPlayerCount,
  type Game,
  type GameInput,
  type GameUpdateInput,
  type Player,
  type WinnerRule,
} from "../data/types";
import {
  assertPlayerPhotoFile,
  cropImageToSquare,
} from "../lib/imageCrop";
import { prepareGameInput } from "../lib/gameForm";
import {
  defaultPlayerColor,
  normalizeHexColor,
  resolvePlayerColor,
} from "../lib/playerColor";

const emptyForm = (): GameInput => ({
  name: "",
  components: [""],
  minPlayers: 2,
  maxPlayers: 4,
  winnerRule: "highest",
  tiebreakerComponent: undefined,
  notes: "",
  avgPlayMinutes: undefined,
  instantVictories: [],
});

type PlayerForm = {
  name: string;
  color: string;
};

type PendingDelete =
  | { kind: "game"; id: string; name: string }
  | { kind: "player"; id: string; name: string }
  | null;

export function ManageGamesScreen() {
  const {
    games,
    createGame,
    updateGame,
    deleteGame,
    players,
    addPlayer,
    updatePlayer,
    deletePlayer,
    uploadPlayerPhoto,
  } = useData();
  const [editing, setEditing] = useState<Game | null>(null);
  const [form, setForm] = useState<GameInput>(emptyForm());
  const [showForm, setShowForm] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [playerForm, setPlayerForm] = useState<PlayerForm>({
    name: "",
    color: defaultPlayerColor(0),
  });
  const [showPlayerForm, setShowPlayerForm] = useState(false);
  const [photoBusyId, setPhotoBusyId] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [playerSaveError, setPlayerSaveError] = useState<string | null>(null);
  const [playerSaving, setPlayerSaving] = useState(false);
  const [gameSaveError, setGameSaveError] = useState<string | null>(null);
  const [gameSaving, setGameSaving] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoTargetId, setPhotoTargetId] = useState<string | null>(null);

  function startCreate() {
    setEditing(null);
    setForm(emptyForm());
    setGameSaveError(null);
    setShowForm(true);
  }

  function startEdit(game: Game) {
    setGameSaveError(null);
    setEditing(game);
    setForm({
      name: game.name,
      components: [...game.components],
      minPlayers: game.minPlayers,
      maxPlayers: game.maxPlayers,
      winnerRule: game.winnerRule,
      tiebreakerComponent: game.tiebreakerComponent,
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
    const cleaned = prepareGameInput(form);
    if (!cleaned) {
      setGameSaveError("Add a name and at least one scoring component.");
      return;
    }

    setGameSaving(true);
    setGameSaveError(null);
    try {
      if (editing) {
        const patch: GameUpdateInput = { ...cleaned };
        if (cleaned.tiebreakerComponent) {
          patch.tiebreakerComponent = cleaned.tiebreakerComponent;
        } else if (editing.tiebreakerComponent) {
          patch.tiebreakerComponent = null;
        } else {
          delete patch.tiebreakerComponent;
        }
        await updateGame(editing._id, patch);
      } else {
        await createGame(cleaned);
      }
      setShowForm(false);
      setEditing(null);
    } catch (err) {
      setGameSaveError(
        err instanceof Error ? err.message : "Could not save game.",
      );
    } finally {
      setGameSaving(false);
    }
  }

  function startCreatePlayer() {
    setEditingPlayer(null);
    setPlayerForm({
      name: "",
      color: defaultPlayerColor(players.length),
    });
    setShowPlayerForm(true);
    setPhotoError(null);
    setPlayerSaveError(null);
  }

  function startEditPlayer(player: Player) {
    const idx = players.findIndex((p) => p._id === player._id);
    setEditingPlayer(player);
    setPlayerForm({
      name: player.name,
      color: resolvePlayerColor(player.color, idx < 0 ? 0 : idx),
    });
    setShowPlayerForm(true);
    setPhotoError(null);
    setPlayerSaveError(null);
  }

  async function onSavePlayer(e: FormEvent) {
    e.preventDefault();
    const name = playerForm.name.trim();
    const color =
      normalizeHexColor(playerForm.color) ??
      normalizeHexColor(playerForm.color.trim());
    if (!name) return;
    if (!color) {
      setPlayerSaveError("Pick a valid color (e.g. #1d4ed8).");
      return;
    }
    setPlayerSaving(true);
    setPlayerSaveError(null);
    try {
      if (editingPlayer) {
        await updatePlayer(editingPlayer._id, { name, color });
      } else {
        await addPlayer(name, color);
      }
      setShowPlayerForm(false);
      setEditingPlayer(null);
    } catch (err) {
      setPlayerSaveError(
        err instanceof Error ? err.message : "Could not save player.",
      );
    } finally {
      setPlayerSaving(false);
    }
  }

  function pickPhoto(playerId: string) {
    setPhotoTargetId(playerId);
    setPhotoError(null);
    photoInputRef.current?.click();
  }

  async function onPhotoSelected(file: File | null) {
    const playerId = photoTargetId;
    setPhotoTargetId(null);
    if (!file || !playerId) return;
    setPhotoBusyId(playerId);
    setPhotoError(null);
    try {
      assertPlayerPhotoFile(file);
      const cropped = await cropImageToSquare(file);
      await uploadPlayerPhoto(playerId, cropped);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Photo upload failed");
    } finally {
      setPhotoBusyId(null);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link to="/" className="text-link icon-inline">
            <ArrowLeft size={16} aria-hidden /> Games
          </Link>
          <h1>Settings</h1>
        </div>
        <IconButton label="Add game" onClick={startCreate}>
          <Plus size={20} aria-hidden />
        </IconButton>
      </header>

      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="visually-hidden"
        onChange={(e) => void onPhotoSelected(e.target.files?.[0] ?? null)}
      />

      {showForm && (
        <form className="panel score-form" onSubmit={onSave}>
          <h2>{editing ? "Edit game" : "New game"}</h2>
          {gameSaveError && (
            <p className="banner banner--error">{gameSaveError}</p>
          )}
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
            <label className="field">
              <span>Tiebreaker (when totals tie)</span>
              <select
                value={form.tiebreakerComponent ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tiebreakerComponent: e.target.value || undefined,
                  })
                }
              >
                <option value="">No tiebreaker (shared win)</option>
                {form.components
                  .map((c) => c.trim())
                  .filter(Boolean)
                  .map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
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
            <button
              type="submit"
              className="btn-primary"
              disabled={gameSaving}
            >
              {gameSaving ? "Saving…" : "Save game"}
            </button>
            <button
              type="button"
              className="text-link"
              disabled={gameSaving}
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
                  onClick={() =>
                    setPendingDelete({
                      kind: "game",
                      id: game._id,
                      name: game.name,
                    })
                  }
                >
                  <Trash2 size={18} aria-hidden />
                </IconButton>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="manage-section">
        <header className="page-header manage-section__header">
          <div>
            <h2>Players</h2>
            <p className="lede tight">
              Colors drive analytics charts. Photos are center-cropped to a
              square before upload.
            </p>
          </div>
          <IconButton label="Add player" onClick={startCreatePlayer}>
            <Plus size={20} aria-hidden />
          </IconButton>
        </header>

        {photoError && <p className="banner banner--error">{photoError}</p>}

        {showPlayerForm && (
          <form className="panel score-form" onSubmit={onSavePlayer}>
            <h2>{editingPlayer ? "Edit player" : "New player"}</h2>
            {playerSaveError && (
              <p className="banner banner--error">{playerSaveError}</p>
            )}
            <label className="field">
              <span>Name</span>
              <input
                value={playerForm.name}
                onChange={(e) =>
                  setPlayerForm({ ...playerForm, name: e.target.value })
                }
                required
              />
            </label>
            <div className="field">
              <span>Color</span>
              <ColorPicker
                value={playerForm.color}
                onChange={(color) => setPlayerForm({ ...playerForm, color })}
              />
            </div>
            <div className="history-actions">
              <button
                type="submit"
                className="btn-primary"
                disabled={playerSaving}
              >
                {playerSaving ? "Saving…" : "Save player"}
              </button>
              <button
                type="button"
                className="text-link"
                disabled={playerSaving}
                onClick={() => {
                  setShowPlayerForm(false);
                  setEditingPlayer(null);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <ul className="game-list">
          {players.map((p, index) => {
            const color = resolvePlayerColor(p.color, index);
            return (
              <li key={p._id} className="manage-row">
                <PlayerAvatar name={p.name} photoUrl={p.photoUrl} size={48} />
                <div className="game-row__meta">
                  <span className="game-row__name">{p.name}</span>
                  <span className="game-row__sub icon-inline">
                    <span
                      className="color-dot"
                      style={{ background: color }}
                      aria-hidden
                    />
                    {color}
                    {photoBusyId === p._id ? " · Uploading…" : ""}
                  </span>
                </div>
                <div className="manage-actions">
                  <IconButton
                    label="Change photo"
                    disabled={photoBusyId === p._id}
                    onClick={() => pickPhoto(p._id)}
                  >
                    <Camera size={18} aria-hidden />
                  </IconButton>
                  <IconButton label="Edit" onClick={() => startEditPlayer(p)}>
                    <Pencil size={18} aria-hidden />
                  </IconButton>
                  <IconButton
                    label="Delete"
                    tone="danger"
                    onClick={() =>
                      setPendingDelete({
                        kind: "player",
                        id: p._id,
                        name: p.name,
                      })
                    }
                  >
                    <Trash2 size={18} aria-hidden />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <ConfirmDialog
        open={pendingDelete?.kind === "game"}
        title={`Delete ${pendingDelete?.name ?? ""}?`}
        description="Related scores will be removed. This cannot be undone."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete?.kind === "game") {
            void deleteGame(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
      />
      <ConfirmDialog
        open={pendingDelete?.kind === "player"}
        title={`Delete ${pendingDelete?.name ?? ""}?`}
        description="They will be removed from the roster. This cannot be undone."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete?.kind === "player") {
            void deletePlayer(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
