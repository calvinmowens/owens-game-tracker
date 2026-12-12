import type { ScoreInput } from "../data/types";

/** Payload we persist for in-progress drafts (status always in_progress). */
export type DraftPayload = Omit<ScoreInput, "status">;

export type AutosaveHint = "Saving…" | "Saved" | "Save failed" | null;

export const AUTOSAVE_DEBOUNCE_MS = 800;
/** Keep "Saving…" visible at least this long to avoid flicker. */
export const AUTOSAVE_MIN_SAVING_MS = 450;

/** In-flight / completed creates keyed by session (survives StrictMode remount). */
const draftCreateCache = new Map<string, Promise<string>>();

/** Test helper / cleanup after submit or delete. */
export function releaseDraftCreate(sessionKey: string) {
  draftCreateCache.delete(sessionKey);
}

/** Test helper. */
export function clearDraftCreateCache() {
  draftCreateCache.clear();
}

/**
 * Exactly one create per sessionKey. Used by the autosave controller and by
 * explicit Save/Submit paths so they cannot race a second insert.
 */
export function ensureDraftCreate(
  sessionKey: string,
  create: () => Promise<string>,
): Promise<string> {
  let pending = draftCreateCache.get(sessionKey);
  if (!pending) {
    pending = create().catch((err) => {
      draftCreateCache.delete(sessionKey);
      throw err;
    });
    draftCreateCache.set(sessionKey, pending);
  }
  return pending;
}

/** Stable JSON for dirty-checking (order-independent entries). */
export function scoreSnapshot(payload: DraftPayload): string {
  const entries = [...payload.entries]
    .map((e) => ({
      playerId: e.playerId,
      componentScores: Object.fromEntries(
        Object.entries(e.componentScores).sort(([a], [b]) =>
          a.localeCompare(b),
        ),
      ),
      instantVictory: e.instantVictory ?? null,
    }))
    .sort((a, b) => a.playerId.localeCompare(b.playerId));

  return JSON.stringify({
    gameId: payload.gameId,
    playedAt: payload.playedAt,
    notes: payload.notes ?? null,
    entries,
  });
}

export function payloadsEqual(a: DraftPayload, b: DraftPayload): boolean {
  return scoreSnapshot(a) === scoreSnapshot(b);
}

export type DraftAutosaveDeps = {
  /** Stable per "start scoring" session; shares one create across remounts. */
  sessionKey: string;
  createScore: (input: ScoreInput) => Promise<string>;
  updateScore: (scoreId: string, input: ScoreInput) => Promise<void>;
  onDraftId: (id: string) => void;
  onHint: (hint: AutosaveHint) => void;
  debounceMs?: number;
  minSavingMs?: number;
  now?: () => number;
  schedule?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  cancel?: (id: ReturnType<typeof setTimeout>) => void;
};

/**
 * Debounced draft autosave with:
 * - dirty check vs last successful save
 * - exactly one create (module cache + pending promise; StrictMode-safe)
 * - updates by id after create
 * - stable Saving/Saved hints (min saving display time)
 */
export class DraftAutosaveController {
  private draftId: string | null;
  private lastSaved: string | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pending: DraftPayload | null = null;
  private writeGeneration = 0;
  private disposed = false;
  private readonly sessionKey: string;
  private readonly debounceMs: number;
  private readonly minSavingMs: number;
  private readonly now: () => number;
  private readonly schedule: (
    fn: () => void,
    ms: number,
  ) => ReturnType<typeof setTimeout>;
  private readonly cancel: (id: ReturnType<typeof setTimeout>) => void;

  private readonly deps: DraftAutosaveDeps;

  constructor(draftId: string | null, deps: DraftAutosaveDeps) {
    this.deps = deps;
    this.draftId = draftId;
    this.sessionKey = deps.sessionKey;
    this.debounceMs = deps.debounceMs ?? AUTOSAVE_DEBOUNCE_MS;
    this.minSavingMs = deps.minSavingMs ?? AUTOSAVE_MIN_SAVING_MS;
    this.now = deps.now ?? (() => Date.now());
    this.schedule = deps.schedule ?? ((fn, ms) => setTimeout(fn, ms));
    this.cancel = deps.cancel ?? ((id) => clearTimeout(id));
  }

  /** Seed last-saved snapshot so the initial hydrate does not write. */
  markSaved(payload: DraftPayload, draftId?: string | null) {
    this.lastSaved = scoreSnapshot(payload);
    if (draftId !== undefined) this.draftId = draftId;
  }

  setDraftId(id: string | null) {
    this.draftId = id;
  }

  getDraftId() {
    return this.draftId;
  }

  /** Schedule a debounced save if payload differs from last save. */
  scheduleSave(payload: DraftPayload) {
    if (this.disposed) return;
    if (payload.entries.length === 0) return;
    const snap = scoreSnapshot(payload);
    if (snap === this.lastSaved) return;

    this.pending = payload;
    if (this.timer !== null) this.cancel(this.timer);
    this.timer = this.schedule(() => {
      this.timer = null;
      void this.flush();
    }, this.debounceMs);
  }

  /** Cancel debounce only (does not abort an in-flight create/update). */
  cancelScheduled() {
    if (this.timer !== null) {
      this.cancel(this.timer);
      this.timer = null;
    }
  }

  dispose() {
    this.disposed = true;
    this.cancelScheduled();
  }

  async flush(): Promise<void> {
    if (this.disposed) return;
    const payload = this.pending;
    if (!payload || payload.entries.length === 0) return;

    const snap = scoreSnapshot(payload);
    if (snap === this.lastSaved) return;

    const gen = ++this.writeGeneration;
    const started = this.now();
    this.deps.onHint("Saving…");

    try {
      const hadId = this.draftId !== null;
      const createBody = payload;
      const id = await this.ensureDraft(createBody);

      const latest = this.pending ?? createBody;
      const latestSnap = scoreSnapshot(latest);
      const createdSnap = scoreSnapshot(createBody);

      // Create already wrote createBody. Only PATCH when we already had a row,
      // or the user edited further while create was in flight.
      if (hadId || latestSnap !== createdSnap) {
        if (latestSnap !== this.lastSaved) {
          await this.deps.updateScore(id, {
            ...latest,
            status: "in_progress",
          });
        }
      }

      if (gen !== this.writeGeneration) return;

      this.lastSaved = scoreSnapshot(this.pending ?? latest);
      await this.holdSaving(started);
      if (gen !== this.writeGeneration || this.disposed) return;
      this.deps.onHint("Saved");
    } catch {
      if (gen !== this.writeGeneration || this.disposed) return;
      await this.holdSaving(started);
      if (gen !== this.writeGeneration || this.disposed) return;
      this.deps.onHint("Save failed");
    }
  }

  /**
   * Create once per sessionKey; concurrent callers and StrictMode remounts
   * share the same promise via a module-level cache.
   */
  async ensureDraft(payload: DraftPayload): Promise<string> {
    if (this.draftId) return this.draftId;

    const id = await ensureDraftCreate(this.sessionKey, () =>
      this.deps.createScore({ ...payload, status: "in_progress" }),
    );
    this.draftId = id;
    this.deps.onDraftId(id);
    return id;
  }

  private async holdSaving(started: number) {
    const elapsed = this.now() - started;
    const wait = this.minSavingMs - elapsed;
    if (wait > 0) {
      await new Promise<void>((resolve) => {
        this.schedule(() => resolve(), wait);
      });
    }
  }
}
