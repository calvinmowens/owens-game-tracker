import { describe, expect, it } from "vitest";
import {
  changedServerCells,
  instantMapFromEntries,
  mergeLiveScoreValues,
  pendingMapsEqual,
  reconcilePendingWithServer,
  remoteHighlightKeys,
  scoreCellKey,
  valuesFromEntries,
} from "./scoreCellSync";

const components = ["Round 1", "Round 2"];
const players = ["calvin", "jenna"];

describe("valuesFromEntries / instantMapFromEntries", () => {
  it("flattens entries onto the component list", () => {
    const values = valuesFromEntries(
      [
        {
          playerId: "calvin",
          componentScores: { "Round 1": 10 },
        },
        {
          playerId: "jenna",
          componentScores: { "Round 1": 3, "Round 2": 7 },
        },
      ],
      components,
    );
    expect(values.calvin?.["Round 1"]).toBe(10);
    expect(values.calvin?.["Round 2"]).toBe(0);
    expect(values.jenna?.["Round 2"]).toBe(7);
    expect(
      instantMapFromEntries([
        { playerId: "calvin", instantVictory: "Military" },
        { playerId: "jenna" },
      ]),
    ).toEqual({ calvin: "Military", jenna: null });
  });
});

describe("mergeLiveScoreValues", () => {
  const server = valuesFromEntries(
    [
      {
        playerId: "calvin",
        componentScores: { "Round 1": 1, "Round 2": 2 },
      },
      {
        playerId: "jenna",
        componentScores: { "Round 1": 5, "Round 2": 6 },
      },
    ],
    components,
  );

  it("mirrors the server when nothing is focused or pending", () => {
    expect(
      mergeLiveScoreValues({
        serverValues: server,
        localValues: {},
        focused: null,
        pending: {},
        playerIds: players,
        components,
      }),
    ).toEqual(server);
  });

  it("keeps the local draft for the focused cell only", () => {
    const local = {
      calvin: { "Round 1": 99, "Round 2": 2 },
      jenna: { "Round 1": 5, "Round 2": 6 },
    };
    const merged = mergeLiveScoreValues({
      serverValues: server,
      localValues: local,
      focused: { playerId: "calvin", component: "Round 1" },
      pending: {},
      playerIds: players,
      components,
    });
    expect(merged.calvin?.["Round 1"]).toBe(99);
    expect(merged.calvin?.["Round 2"]).toBe(2);
    expect(merged.jenna?.["Round 1"]).toBe(5);
  });

  it("shows pending writes over server until reconciled", () => {
    const key = scoreCellKey("jenna", "Round 2");
    const merged = mergeLiveScoreValues({
      serverValues: server,
      localValues: server,
      focused: null,
      pending: { [key]: 42 },
      playerIds: players,
      components,
    });
    expect(merged.jenna?.["Round 2"]).toBe(42);
    expect(merged.jenna?.["Round 1"]).toBe(5);
  });
});

describe("reconcilePendingWithServer / highlights", () => {
  it("drops pending cells once the server matches", () => {
    const key = scoreCellKey("calvin", "Round 1");
    const pending = { [key]: 1, [scoreCellKey("jenna", "Round 1")]: 9 };
    const server = valuesFromEntries(
      [
        {
          playerId: "calvin",
          componentScores: { "Round 1": 1, "Round 2": 0 },
        },
        {
          playerId: "jenna",
          componentScores: { "Round 1": 5, "Round 2": 0 },
        },
      ],
      components,
    );
    const next = reconcilePendingWithServer(pending, server);
    expect(next).toEqual({
      [scoreCellKey("jenna", "Round 1")]: 9,
    });
    expect(pendingMapsEqual(next, next)).toBe(true);
    expect(pendingMapsEqual(next, pending)).toBe(false);
  });

  it("lists remote highlight keys excluding focused and pending", () => {
    const changed = [
      scoreCellKey("calvin", "Round 1"),
      scoreCellKey("jenna", "Round 2"),
    ];
    expect(
      remoteHighlightKeys({
        changedKeys: changed,
        focused: { playerId: "calvin", component: "Round 1" },
        pending: { [scoreCellKey("jenna", "Round 2")]: 1 },
      }),
    ).toEqual([]);
    expect(
      remoteHighlightKeys({
        changedKeys: changed,
        focused: null,
        pending: {},
      }),
    ).toEqual(changed);
  });

  it("detects changed server cells", () => {
    const prev = valuesFromEntries(
      [
        {
          playerId: "calvin",
          componentScores: { "Round 1": 1, "Round 2": 2 },
        },
      ],
      components,
    );
    const next = valuesFromEntries(
      [
        {
          playerId: "calvin",
          componentScores: { "Round 1": 1, "Round 2": 9 },
        },
      ],
      components,
    );
    expect(changedServerCells(prev, next, ["calvin"], components)).toEqual([
      scoreCellKey("calvin", "Round 2"),
    ]);
  });
});
