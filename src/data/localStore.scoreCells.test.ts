/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from "vitest";
import { localApi } from "./localStore";

describe("localStore per-cell score writes", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("keeps both cells when two targeted writes land in sequence", () => {
    const games = localApi.listGames();
    const players = localApi.listPlayers();
    const game = games[0]!;
    const a = players[0]!;
    const b = players[1]!;
    const c0 = game.components[0]!;
    const c1 = game.components[1] ?? game.components[0]!;

    const scoreId = localApi.createScore({
      gameId: game._id,
      playedAt: Date.now(),
      status: "in_progress",
      entries: [
        {
          playerId: a._id,
          componentScores: Object.fromEntries(
            game.components.map((c) => [c, 0]),
          ),
          instantVictory: null,
        },
        {
          playerId: b._id,
          componentScores: Object.fromEntries(
            game.components.map((c) => [c, 0]),
          ),
          instantVictory: null,
        },
      ],
    });

    localApi.setScoreComponent(scoreId, a._id, c0, 11);
    localApi.setScoreComponent(scoreId, b._id, c1, 22);

    const score = localApi.getScore(scoreId)!;
    expect(score.entries.find((e) => e.playerId === a._id)?.componentScores[c0]).toBe(
      11,
    );
    expect(score.entries.find((e) => e.playerId === b._id)?.componentScores[c1]).toBe(
      22,
    );
  });
});

describe("localStore player delete", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("refuses to delete a player who still appears on a score", () => {
    const game = localApi.listGames()[0]!;
    const player = localApi.listPlayers()[0]!;
    localApi.createScore({
      gameId: game._id,
      playedAt: Date.now(),
      status: "completed",
      entries: [
        {
          playerId: player._id,
          componentScores: Object.fromEntries(
            game.components.map((c) => [c, 1]),
          ),
        },
      ],
    });

    expect(() => localApi.deletePlayer(player._id)).toThrow(
      "Player still appears on a score",
    );
    expect(localApi.listPlayers().some((p) => p._id === player._id)).toBe(true);
  });

  it("deletes a player who is not on any score", () => {
    const id = localApi.addPlayer("Guest");
    localApi.deletePlayer(id);
    expect(localApi.listPlayers().some((p) => p._id === id)).toBe(false);
  });
});
