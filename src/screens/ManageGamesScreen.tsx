import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Camera,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ColorPicker } from "../components/ColorPicker";
import { GameArt } from "../components/GameArt";
import { IconButton } from "../components/IconButton";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { isUploadedGameIconUrl } from "../data/artConfig";
import { useData } from "../data/DataProvider";
import {
  formatAvgPlayTime,
  formatPlayerCount,
  type Game,
  type GameInput,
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
  notes: "",
  avgPlayMinutes: undefined,
  instantVictories: [],
  tiebreakerComponents: [],
});

function namedComponents(components: string[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const raw of components) {
    const name = raw.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    names.push(name);
  }
  return names;
}

function moveItem<T>(items: T[], index: number, delta: number): T[] {
  const nextIndex = index + delta;
  if (nextIndex < 0 || nextIndex >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(index, 1);
  next.splice(nextIndex, 0, item!);
  return next;
}

type PlayerForm = {
  name: string;
  color: string;
};

type PendingGameIcon = {
  blob: Blob;
  previewUrl: string;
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
    uploadGameIcon,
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
  const [pendingIcon, setPendingIcon] = useState<PendingGameIcon | null>(null);
  const [iconCropping, setIconCropping] = useState(false);
  const iconInputRef = useRef<HTMLInputElement>(null);
  const iconCropGen = useRef(0);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoTargetId, setPhotoTargetId] = useState<string | null>(null);

  function abandonIconCrop() {
    iconCropGen.current += 1;
    setIconCropping(false);
  }

  useEffect(() => {
    if (!pendingIcon) return;
    return () => URL.revokeObjectURL(pendingIcon.previewUrl);
  }, [pendingIcon]);

  function startCreate() {
    abandonIconCrop();
    setEditing(null);
    setForm(emptyForm());
    setPendingIcon(null);
    setGameSaveError(null);
    setShowForm(true);
  }

  function startEdit(game: Game) {
    abandonIconCrop();
    setGameSaveError(null);
    setPendingIcon(null);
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
      tiebreakerComponents: [...(game.tiebreakerComponents ?? [])],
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
    let savedId: string | null = null;
    try {
      if (editing) {
        await updateGame(editing._id, cleaned);
        savedId = editing._id;
      } else {
        savedId = await createGame(cleaned);
        setEditing({ _id: savedId, ...cleaned });
      }
      if (pendingIcon) await uploadGameIcon(savedId, pendingIcon.blob);
      closeGameForm();
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Could not save game.";
      setGameSaveError(
        savedId
          ? `Game saved, but the icon did not upload: ${reason}`
          : reason,
      );
    } finally {
      setGameSaving(false);
    }
  }

  function closeGameForm() {
    abandonIconCrop();
    setShowForm(false);
    setEditing(null);
    setPendingIcon(null);
  }

  async function onIconSelected(file: File | null) {
    if (!file) return;
    const gen = ++iconCropGen.current;
    setIconCropping(true);
    setGameSaveError(null);
    try {
      assertPlayerPhotoFile(file);
      const blob = await cropImageToSquare(file);
      if (gen !== iconCropGen.current) return;
      setPendingIcon({ blob, previewUrl: URL.createObjectURL(blob) });
    } catch (err) {
      if (gen !== iconCropGen.current) return;
      setGameSaveError(
        err instanceof Error ? err.message : "Could not read that image.",
      );
    } finally {
      if (gen === iconCropGen.current) {
        setIconCropping(false);
        if (iconInputRef.current) iconInputRef.current.value = "";
      }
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

  const gameForm = showForm ? (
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
          <div className="field">
            <span>Icon</span>
            <div className="game-icon-picker">
              <GameArt
                name={form.name}
                imageUrl={pendingIcon?.previewUrl ?? form.imageUrl}
                accentColor={form.accentColor}
              />
              <button
                type="button"
                className="btn-secondary"
                disabled={gameSaving || iconCropping}
                onClick={() => iconInputRef.current?.click()}
              >
                {iconCropping
                  ? "Preparing…"
                  : pendingIcon || isUploadedGameIconUrl(form.imageUrl)
                    ? "Change image"
                    : "Choose image"}
              </button>
              <input
                ref={iconInputRef}
                type="file"
                accept="image/*"
                className="visually-hidden"
                onChange={(e) =>
                  void onIconSelected(e.target.files?.[0] ?? null)
                }
              />
            </div>
          </div>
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
                    const allowed = new Set(namedComponents(next));
                    setForm({
                      ...form,
                      components: next,
                      tiebreakerComponents: (
                        form.tiebreakerComponents ?? []
                      ).filter((name) => allowed.has(name)),
                    });
                  }}
                  placeholder={`Component ${i + 1}`}
                  required
                />
                <IconButton
                  label="Remove component"
                  tone="danger"
                  disabled={form.components.length <= 1}
                  onClick={() => {
                    const next = form.components.filter((_, j) => j !== i);
                    const allowed = new Set(namedComponents(next));
                    setForm({
                      ...form,
                      components: next,
                      tiebreakerComponents: (
                        form.tiebreakerComponents ?? []
                      ).filter((name) => allowed.has(name)),
                    });
                  }}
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

          <fieldset className="fieldset">
            <legend>Tiebreakers (when totals tie)</legend>
            <p className="muted tight">
              Used in this order. Each line uses the same{" "}
              {form.winnerRule === "lowest" ? "lowest" : "highest"} score rule
              as the game. The next line is used only when the previous one
              also ties.
            </p>
            {(form.tiebreakerComponents ?? []).length === 0 ? (
              <p className="muted tight">No tiebreakers. Tied totals stay a tie.</p>
            ) : (
              <ol className="tiebreaker-list">
                {(form.tiebreakerComponents ?? []).map((name, i, list) => (
                  <li key={name} className="tiebreaker-row">
                    <span>
                      {i + 1}. {name}
                    </span>
                    <div className="manage-actions">
                      <IconButton
                        label={`Move ${name} up`}
                        disabled={i === 0}
                        onClick={() =>
                          setForm({
                            ...form,
                            tiebreakerComponents: moveItem(list, i, -1),
                          })
                        }
                      >
                        <ArrowUp size={16} aria-hidden />
                      </IconButton>
                      <IconButton
                        label={`Move ${name} down`}
                        disabled={i === list.length - 1}
                        onClick={() =>
                          setForm({
                            ...form,
                            tiebreakerComponents: moveItem(list, i, 1),
                          })
                        }
                      >
                        <ArrowDown size={16} aria-hidden />
                      </IconButton>
                      <IconButton
                        label={`Remove ${name} tiebreaker`}
                        tone="danger"
                        onClick={() =>
                          setForm({
                            ...form,
                            tiebreakerComponents: list.filter(
                              (item) => item !== name,
                            ),
                          })
                        }
                      >
                        <Trash2 size={16} aria-hidden />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {(() => {
              const selected = new Set(form.tiebreakerComponents ?? []);
              const available = namedComponents(form.components).filter(
                (name) => !selected.has(name),
              );
              if (available.length === 0) return null;
              return (
                <div className="inline-add">
                  <select
                    aria-label="Add tiebreaker component"
                    defaultValue=""
                    key={available.join("|")}
                    onChange={(e) => {
                      const name = e.target.value;
                      if (!name) return;
                      setForm({
                        ...form,
                        tiebreakerComponents: [
                          ...(form.tiebreakerComponents ?? []),
                          name,
                        ],
                      });
                    }}
                  >
                    <option value="">Add a scoring component…</option>
                    {available.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })()}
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
              disabled={gameSaving || iconCropping}
            >
              {gameSaving ? "Saving…" : "Save game"}
            </button>
            <button
              type="button"
              className="text-link"
              disabled={gameSaving}
              onClick={closeGameForm}
            >
              Cancel
            </button>
          </div>
        </form>
  ) : null;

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

      {!editing && gameForm}

      <ul className="game-list">
        {games.map((game) => {
          const time = formatAvgPlayTime(game.avgPlayMinutes);
          const editingThisGame = editing?._id === game._id;
          return (
            <Fragment key={game._id}>
              <li className="manage-row">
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
              {editingThisGame && gameForm ? (
                <li className="manage-edit-item">{gameForm}</li>
              ) : null}
            </Fragment>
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
        {playerSaveError && !showPlayerForm && (
          <p className="banner banner--error">{playerSaveError}</p>
        )}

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
        description="They will be removed from the roster. Players who still appear on a score cannot be deleted."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete?.kind === "player") {
            const playerId = pendingDelete.id;
            setPendingDelete(null);
            void deletePlayer(playerId).catch((err: unknown) => {
              setPlayerSaveError(
                err instanceof Error ? err.message : "Could not delete player.",
              );
            });
            return;
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
