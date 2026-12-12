import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AUTOSAVE_DEBOUNCE_MS,
  clearDraftCreateCache,
  DraftAutosaveController,
  payloadsEqual,
  releaseDraftCreate,
  scoreSnapshot,
  type DraftPayload,
} from "./draftAutosave";

function basePayload(overrides?: Partial<DraftPayload>): DraftPayload {
  return {
    gameId: "g1",
    playedAt: 1_700_000_000_000,
    entries: [
      {
        playerId: "p2",
        componentScores: { Military: 0, Science: 1 },
        instantVictory: null,
      },
      {
        playerId: "p1",
        componentScores: { Science: 2, Military: 3 },
        instantVictory: "Military",
      },
    ],
    ...overrides,
  };
}

describe("scoreSnapshot", () => {
  it("is order-independent for entries and component keys", () => {
    const a = basePayload();
    const b = basePayload({
      entries: [
        {
          playerId: "p1",
          componentScores: { Military: 3, Science: 2 },
          instantVictory: "Military",
        },
        {
          playerId: "p2",
          componentScores: { Science: 1, Military: 0 },
          instantVictory: null,
        },
      ],
    });
    expect(scoreSnapshot(a)).toBe(scoreSnapshot(b));
    expect(payloadsEqual(a, b)).toBe(true);
  });

  it("changes when a score value changes", () => {
    const a = basePayload();
    const b = basePayload({
      entries: a.entries.map((e) =>
        e.playerId === "p1"
          ? {
              ...e,
              componentScores: { ...e.componentScores, Military: 99 },
            }
          : e,
      ),
    });
    expect(scoreSnapshot(a)).not.toBe(scoreSnapshot(b));
  });
});

describe("DraftAutosaveController", () => {
  afterEach(() => {
    vi.useRealTimers();
    clearDraftCreateCache();
  });

  function setup(sessionKey = "test-session") {
    vi.useFakeTimers();
    const creates: DraftPayload[] = [];
    const updates: Array<{ id: string; payload: DraftPayload }> = [];
    const hints: string[] = [];
    const draftIds: string[] = [];
    let createCount = 0;

    const controller = new DraftAutosaveController(null, {
      sessionKey,
      debounceMs: AUTOSAVE_DEBOUNCE_MS,
      minSavingMs: 0,
      createScore: async (input) => {
        createCount += 1;
        creates.push(input);
        await Promise.resolve();
        return `draft-${createCount}`;
      },
      updateScore: async (id, input) => {
        updates.push({ id, payload: input });
        await Promise.resolve();
      },
      onDraftId: (id) => draftIds.push(id),
      onHint: (h) => {
        if (h) hints.push(h);
      },
    });

    return { controller, creates, updates, hints, draftIds, getCreateCount: () => createCount };
  }

  it("debounces and creates exactly once for repeated scheduleSave", async () => {
    const { controller, creates, getCreateCount, hints, draftIds } = setup();
    const payload = basePayload();

    controller.scheduleSave(payload);
    controller.scheduleSave(payload);
    controller.scheduleSave({
      ...payload,
      entries: payload.entries.map((e) =>
        e.playerId === "p1"
          ? { ...e, componentScores: { ...e.componentScores, Science: 5 } }
          : e,
      ),
    });

    expect(getCreateCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);
    await vi.runAllTimersAsync();

    expect(getCreateCount()).toBe(1);
    expect(creates).toHaveLength(1);
    expect(draftIds).toEqual(["draft-1"]);
    expect(hints.filter((h) => h === "Saving…").length).toBeGreaterThanOrEqual(1);
    expect(hints.at(-1)).toBe("Saved");

    controller.dispose();
  });

  it("does not re-save when payload is unchanged (idle)", async () => {
    const { controller, getCreateCount, updates } = setup();
    const payload = basePayload();

    controller.scheduleSave(payload);
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);
    await vi.runAllTimersAsync();
    expect(getCreateCount()).toBe(1);

    controller.scheduleSave(payload);
    controller.scheduleSave(structuredClone(payload));
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS * 2);
    await vi.runAllTimersAsync();

    expect(getCreateCount()).toBe(1);
    expect(updates).toHaveLength(0);
    controller.dispose();
  });

  it("shares one create promise under concurrent ensureDraft / flush races", async () => {
    vi.useFakeTimers();
    let resolveCreate!: (id: string) => void;
    const createStarted = vi.fn();
    const controller = new DraftAutosaveController(null, {
      sessionKey: "race-session",
      debounceMs: 0,
      minSavingMs: 0,
      createScore: () => {
        createStarted();
        return new Promise<string>((resolve) => {
          resolveCreate = resolve;
        });
      },
      updateScore: async () => {},
      onDraftId: () => {},
      onHint: () => {},
    });

    const payload = basePayload();
    const p1 = controller.ensureDraft(payload);
    const p2 = controller.ensureDraft(payload);
    expect(createStarted).toHaveBeenCalledTimes(1);

    resolveCreate("only-one");
    await expect(Promise.all([p1, p2])).resolves.toEqual(["only-one", "only-one"]);
    expect(controller.getDraftId()).toBe("only-one");
    controller.dispose();
  });

  it("reuses the cached create across a StrictMode-style remount", async () => {
    vi.useFakeTimers();
    let createCount = 0;
    let resolveCreate!: (id: string) => void;
    const make = () =>
      new DraftAutosaveController(null, {
        sessionKey: "strict-session",
        debounceMs: 0,
        minSavingMs: 0,
        createScore: () => {
          createCount += 1;
          return new Promise<string>((resolve) => {
            resolveCreate = resolve;
          });
        },
        updateScore: async () => {},
        onDraftId: () => {},
        onHint: () => {},
      });

    const first = make();
    const pending = first.ensureDraft(basePayload());
    first.dispose();

    const second = make();
    const pending2 = second.ensureDraft(basePayload());
    expect(createCount).toBe(1);

    resolveCreate("survived");
    await expect(Promise.all([pending, pending2])).resolves.toEqual([
      "survived",
      "survived",
    ]);
    releaseDraftCreate("strict-session");
    second.dispose();
  });

  it("updates by id after the draft exists", async () => {
    const { controller, updates, getCreateCount } = setup();
    const payload = basePayload();

    controller.scheduleSave(payload);
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);
    await vi.runAllTimersAsync();

    const next = {
      ...payload,
      playedAt: payload.playedAt + 86_400_000,
    };
    controller.scheduleSave(next);
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);
    await vi.runAllTimersAsync();

    expect(getCreateCount()).toBe(1);
    expect(updates).toHaveLength(1);
    expect(updates[0]?.id).toBe("draft-1");
    expect(updates[0]?.payload.playedAt).toBe(next.playedAt);
    controller.dispose();
  });

  it("markSaved prevents an immediate create for hydrated drafts", async () => {
    const { controller, getCreateCount } = setup();
    const payload = basePayload();
    controller.markSaved(payload, "existing");
    controller.scheduleSave(payload);
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);
    await vi.runAllTimersAsync();
    expect(getCreateCount()).toBe(0);
    controller.dispose();
  });

  it("patches when edits arrive while create is in flight", async () => {
    vi.useFakeTimers();
    let resolveCreate!: (id: string) => void;
    const updates: DraftPayload[] = [];
    const controller = new DraftAutosaveController(null, {
      sessionKey: "inflight-edit",
      debounceMs: AUTOSAVE_DEBOUNCE_MS,
      minSavingMs: 0,
      createScore: () =>
        new Promise<string>((resolve) => {
          resolveCreate = resolve;
        }),
      updateScore: async (_id, input) => {
        updates.push(input);
      },
      onDraftId: () => {},
      onHint: () => {},
    });

    const first = basePayload();
    controller.scheduleSave(first);
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);

    const second = {
      ...first,
      entries: first.entries.map((e) =>
        e.playerId === "p1"
          ? { ...e, componentScores: { ...e.componentScores, Military: 7 } }
          : e,
      ),
    };
    // pending updates while create still hanging
    controller.scheduleSave(second);
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);

    resolveCreate("draft-x");
    await vi.runAllTimersAsync();

    expect(updates).toHaveLength(1);
    expect(updates[0]?.entries.find((e) => e.playerId === "p1")?.componentScores
      .Military).toBe(7);
    controller.dispose();
  });
});
