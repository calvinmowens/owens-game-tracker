import { afterEach, describe, expect, it, vi } from "vitest";
import { CellAutosaveController, CELL_AUTOSAVE_DEBOUNCE_MS } from "./cellAutosave";
import { scoreCellKey } from "./scoreCellSync";

describe("CellAutosaveController", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("debounces and writes the latest value per cell", async () => {
    vi.useFakeTimers();
    const writes: Array<{ playerId: string; component: string; value: number }> =
      [];
    const pending: Record<string, number | undefined> = {};
    const controller = new CellAutosaveController({
      writeCell: async (w) => {
        writes.push(w);
      },
      onPending: (key, value) => {
        pending[key] = value;
      },
    });

    controller.scheduleWrite({
      playerId: "a",
      component: "Round 1",
      value: 1,
    });
    controller.scheduleWrite({
      playerId: "a",
      component: "Round 1",
      value: 7,
    });
    controller.scheduleWrite({
      playerId: "b",
      component: "Round 1",
      value: 3,
    });

    expect(pending[scoreCellKey("a", "Round 1")]).toBe(7);
    expect(writes).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(CELL_AUTOSAVE_DEBOUNCE_MS);
    expect(writes).toEqual([
      { playerId: "a", component: "Round 1", value: 7 },
      { playerId: "b", component: "Round 1", value: 3 },
    ]);
    // Pending stays until the live query reconciles.
    expect(pending[scoreCellKey("a", "Round 1")]).toBe(7);

    controller.dispose();
  });

  it("clears pending when a write fails and nothing newer is queued", async () => {
    vi.useFakeTimers();
    const pending: Record<string, number | undefined> = {};
    const controller = new CellAutosaveController({
      writeCell: async () => {
        throw new Error("boom");
      },
      onPending: (key, value) => {
        pending[key] = value;
      },
    });

    controller.scheduleWrite({
      playerId: "a",
      component: "X",
      value: 4,
    });
    await vi.advanceTimersByTimeAsync(CELL_AUTOSAVE_DEBOUNCE_MS);
    expect(pending[scoreCellKey("a", "X")]).toBeUndefined();
    controller.dispose();
  });
});
