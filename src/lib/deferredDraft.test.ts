import { describe, expect, it } from "vitest";
import {
  entriesForNewDraft,
  instantVictorySelected,
  shouldPersistNewGameDraft,
} from "./deferredDraft";

describe("shouldPersistNewGameDraft", () => {
  const base = {
    baselinePlayedAtYmd: "2026-12-21",
    playedAtYmd: "2026-12-21",
    scoreFieldTouched: false,
    instantByPlayer: { p1: null, p2: null },
  };

  it("does not persist on defaults only", () => {
    expect(shouldPersistNewGameDraft(base)).toBe(false);
  });

  it("persists after a score field is touched", () => {
    expect(
      shouldPersistNewGameDraft({ ...base, scoreFieldTouched: true }),
    ).toBe(true);
  });

  it("persists when instant victory is selected", () => {
    expect(
      shouldPersistNewGameDraft({
        ...base,
        instantByPlayer: { p1: "Military", p2: null },
      }),
    ).toBe(true);
  });

  it("persists when the play date differs from mount baseline", () => {
    expect(
      shouldPersistNewGameDraft({
        ...base,
        playedAtYmd: "2026-12-20",
      }),
    ).toBe(true);
  });

  it("does not persist when only players would change", () => {
    expect(shouldPersistNewGameDraft(base)).toBe(false);
  });
});

describe("instantVictorySelected", () => {
  it("detects a non-null label", () => {
    expect(instantVictorySelected({ a: "Science" })).toBe(true);
    expect(instantVictorySelected({ a: null })).toBe(false);
  });
});

describe("entriesForNewDraft", () => {
  it("maps display values and instants into create entries", () => {
    expect(
      entriesForNewDraft({
        playerIds: ["p1"],
        components: ["Military", "Science"],
        displayValues: { p1: { Military: 3, Science: 1 } },
        instantByPlayer: { p1: null },
      }),
    ).toEqual([
      {
        playerId: "p1",
        componentScores: { Military: 3, Science: 1 },
        instantVictory: null,
      },
    ]);
  });
});
