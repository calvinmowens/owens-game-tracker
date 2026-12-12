import { ArrowLeft, Check, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { IconButton } from "../components/IconButton";
import { InstantVictoryBadge } from "../components/InstantVictoryBadge";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { ScoreNumberInput } from "../components/ScoreNumberInput";
import { useData } from "../data/DataProvider";
import { finalizeScore } from "../lib/scoring";

export function NewScoreScreen() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { games, players, createScore, updateScore, deleteScore, addPlayer } =
    useData();
  const game = games.find((g) => g._id === gameId);

  const defaults = useMemo(() => {
    const named = ["Calvin", "Jenna"]
      .map((n) => players.find((p) => p.name === n)?._id)
      .filter(Boolean) as string[];
    if (named.length >= 2) {
      return named.slice(0, Math.max(game?.minPlayers ?? 2, 2));
    }
    return players.slice(0, game?.minPlayers ?? 2).map((p) => p._id);
  }, [players, game]);

  const [selected, setSelected] = useState<string[]>(defaults);
  const [playedAt, setPlayedAt] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [values, setValues] = useState<
    Record<string, Record<string, number | undefined>>
  >({});
  const [instantByPlayer, setInstantByPlayer] = useState<
    Record<string, string | null>
  >({});
  const [draftId, setDraftId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveHint, setSaveHint] = useState<string | null>(null);
  const creatingRef = useRef(false);

  useEffect(() => {
    setSelected(defaults);
  }, [defaults]);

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

  function setComponent(playerId: string, component: string, num: number) {
    setValues((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] ?? {}),
        [component]: num,
      },
    }));
  }

  function setInstantVictory(playerId: string, label: string, on: boolean) {
    setInstantByPlayer((prev) => {
      const next: Record<string, string | null> = { ...prev };
      if (!on) {
        if (next[playerId] === label) next[playerId] = null;
        return next;
      }
      // Only one player may hold an instant victory at a time.
      for (const id of Object.keys(next)) next[id] = null;
      next[playerId] = label;
      return next;
    });
  }

  const draft = finalizeScore(
    selected.map((playerId) => ({
      playerId,
      componentScores: Object.fromEntries(
        game.components.map((c) => [c, values[playerId]?.[c] ?? 0]),
      ),
      instantVictory: instantByPlayer[playerId] ?? null,
    })),
    game.winnerRule,
    game.components,
  );

  const payload = useMemo(
    () => ({
      gameId: game._id,
      playedAt: new Date(playedAt + "T12:00:00").getTime(),
      entries: draft.entries.map(
        ({ playerId, componentScores, instantVictory }) => ({
          playerId,
          componentScores,
          instantVictory: instantVictory ?? null,
        }),
      ),
    }),
    [game._id, playedAt, draft.entries],
  );

  // Autosave draft whenever entries/players/date change.
  useEffect(() => {
    let cancelled = false;
    async function persist() {
      if (selected.length === 0) return;
      setSaveHint("Saving…");
      try {
        if (!draftId) {
          if (creatingRef.current) return;
          creatingRef.current = true;
          const id = await createScore({
            ...payload,
            status: "in_progress",
          });
          if (!cancelled) {
            setDraftId(id);
            setSaveHint("Saved");
          }
          creatingRef.current = false;
        } else {
          await updateScore(draftId, {
            ...payload,
            status: "in_progress",
          });
          if (!cancelled) setSaveHint("Saved");
        }
      } catch {
        if (!cancelled) setSaveHint("Save failed");
        creatingRef.current = false;
      }
    }
    const t = window.setTimeout(persist, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [payload, selected.length, draftId, createScore, updateScore]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (draftId) {
        await updateScore(draftId, { ...payload, status: "completed" });
      } else {
        await createScore({ ...payload, status: "completed" });
      }
      navigate("/history");
    } finally {
      setBusy(false);
    }
  }

  async function onSaveAndExit() {
    setBusy(true);
    try {
      if (draftId) {
        await updateScore(draftId, { ...payload, status: "in_progress" });
      } else {
        await createScore({ ...payload, status: "in_progress" });
      }
      navigate("/");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (draftId) await deleteScore(draftId);
    navigate("/");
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
          <Link to="/" className="text-link icon-inline">
            <ArrowLeft size={16} aria-hidden /> Games
          </Link>
          <h1>{game.name}</h1>
          {saveHint && <p className="muted tight">{saveHint} · draft</p>}
        </div>
        {draftId && (
          confirmDelete ? (
            <span className="confirm-row">
              Delete?
              <button type="button" className="btn-danger-text" onClick={onDelete}>
                Yes
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => setConfirmDelete(false)}
              >
                No
              </button>
            </span>
          ) : (
            <IconButton
              label="Delete draft"
              tone="danger"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={18} aria-hidden />
            </IconButton>
          )
        )}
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
              <IconButton label="Add player" onClick={onAddPlayer}>
                <Plus size={18} aria-hidden />
              </IconButton>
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
                <InstantVictoryBadge label={entry.instantVictory} />
              </div>
              {(game.instantVictories?.length ?? 0) > 0 && (
                <div className="instant-checks">
                  {game.instantVictories!.map((label) => (
                    <label key={label} className="check-row">
                      <input
                        type="checkbox"
                        checked={instantByPlayer[playerId] === label}
                        onChange={(e) =>
                          setInstantVictory(playerId, label, e.target.checked)
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}
              <div className="component-grid">
                {game.components.map((component) => (
                  <label key={component} className="field">
                    <span>{component}</span>
                    <ScoreNumberInput
                      value={values[playerId]?.[component]}
                      onValueChange={(n) =>
                        setComponent(playerId, component, n)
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
        <button
          type="button"
          className="btn-secondary icon-inline"
          disabled={busy}
          onClick={onSaveAndExit}
        >
          <Check size={16} aria-hidden /> Save and exit
        </button>
      </form>
    </div>
  );
}
