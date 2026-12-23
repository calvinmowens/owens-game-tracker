/**
 * @vitest-environment jsdom
 *
 * Applies the TLA+ LiveScoreCells actions to localApi (the in-process
 * mirror of convex/scores.ts). Distinct-cell setScoreComponent writes
 * must both survive. A stale scores.update of a cloned entries[] array
 * is the known counterexample.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { localApi } from "../../src/data/localStore";
import { computeWinners, finalizeScore } from "../../src/lib/scoring";
import type { ScoreInput } from "../../src/data/types";

const STORAGE_KEY = "game-score-tracker:v5-player-colors";

/** Stale whole-document write used only as the LiveScoreCells counterexample. */
function staleWholeDocumentUpdate(scoreId: string, input: ScoreInput): void {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) throw new Error("Missing local store");
  const db = JSON.parse(raw) as {
    games: Array<{
      _id: string;
      winnerRule: "highest" | "lowest";
      components: string[];
      tiebreakerComponents?: string[];
    }>;
    scores: Array<{
      _id: string;
      gameId: string;
      playedAt: number;
      startedAt?: number;
      entries: ScoreInput["entries"];
      winnerIds: string[];
      notes?: string;
      status?: "in_progress" | "completed";
    }>;
  };
  const idx = db.scores.findIndex((s) => s._id === scoreId);
  if (idx < 0) throw new Error("Score not found");
  const game = db.games.find((g) => g._id === input.gameId);
  if (!game) throw new Error("Game not found");
  const finalized = finalizeScore(
    input.entries,
    game.winnerRule,
    game.components,
    game.tiebreakerComponents,
  );
  db.scores[idx] = {
    ...db.scores[idx],
    gameId: input.gameId,
    playedAt: input.playedAt,
    ...(input.startedAt !== undefined ? { startedAt: input.startedAt } : {}),
    entries: finalized.entries,
    winnerIds: finalized.winnerIds,
    notes: input.notes,
    status: input.status ?? db.scores[idx].status ?? "completed",
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function startDraft() {
  const games = localApi.listGames();
  const players = localApi.listPlayers();
  const game = games.find((g) => g.components.length >= 2) ?? games[0]!;
  const a = players[0]!;
  const b = players[1]!;
  const c0 = game.components[0]!;
  const c1 = game.components[1] ?? game.components[0]!;
  const zeros = Object.fromEntries(game.components.map((c) => [c, 0]));
  const scoreId = localApi.createScore({
    gameId: game._id,
    playedAt: Date.now(),
    status: "in_progress",
    entries: [
      { playerId: a._id, componentScores: { ...zeros }, instantVictory: null },
      { playerId: b._id, componentScores: { ...zeros }, instantVictory: null },
    ],
  });
  return { scoreId, game, a, b, c0, c1 };
}

function cell(
  scoreId: string,
  playerId: string,
  component: string,
): number | undefined {
  return localApi
    .getScore(scoreId)
    ?.entries.find((e) => e.playerId === playerId)?.componentScores[component];
}

function winnersMatch(scoreId: string, winnerRule: "highest" | "lowest") {
  const score = localApi.getScore(scoreId)!;
  const game = localApi.getGame(score.gameId);
  expect(score.winnerIds).toEqual(
    computeWinners(score.entries, winnerRule, game?.tiebreakerComponents),
  );
}

describe("LiveScoreCells correspondence (localApi = convex/scores.ts)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("keeps both cells across setScoreComponent then setScorePlayers", () => {
    const { scoreId, game, a, b, c0, c1 } = startDraft();

    localApi.setScoreComponent(scoreId, a._id, c0, 5);
    localApi.setScoreComponent(scoreId, b._id, c1, 7);
    expect(cell(scoreId, a._id, c0)).toBe(5);
    expect(cell(scoreId, b._id, c1)).toBe(7);
    winnersMatch(scoreId, game.winnerRule);

    localApi.setScorePlayers(scoreId, [a._id, b._id]);
    expect(cell(scoreId, a._id, c0)).toBe(5);
    expect(cell(scoreId, b._id, c1)).toBe(7);
    winnersMatch(scoreId, game.winnerRule);

    if (game.instantVictories?.[0]) {
      localApi.setScoreInstantVictory(scoreId, a._id, game.instantVictories[0]);
      expect(cell(scoreId, a._id, c0)).toBe(5);
      expect(cell(scoreId, b._id, c1)).toBe(7);
      winnersMatch(scoreId, game.winnerRule);
    }

    localApi.setScorePlayers(scoreId, [a._id]);
    expect(cell(scoreId, a._id, c0)).toBe(5);
    expect(
      localApi.getScore(scoreId)!.entries.find((e) => e.playerId === b._id),
    ).toBeUndefined();
    winnersMatch(scoreId, game.winnerRule);
  });

  it("fails CellMatchesLastWrite on stale whole-document updateScore", () => {
    const { scoreId, game, a, b, c0, c1 } = startDraft();
    const snap = structuredClone(localApi.getScore(scoreId)!);

    const fromA = structuredClone(snap);
    const entryA = fromA.entries.find((e) => e.playerId === a._id)!;
    entryA.componentScores = { ...entryA.componentScores, [c0]: 5 };

    const fromB = structuredClone(snap);
    const entryB = fromB.entries.find((e) => e.playerId === b._id)!;
    entryB.componentScores = { ...entryB.componentScores, [c1]: 7 };

    staleWholeDocumentUpdate(scoreId, {
      gameId: game._id,
      playedAt: fromA.playedAt,
      entries: fromA.entries,
      status: "in_progress",
    });
    staleWholeDocumentUpdate(scoreId, {
      gameId: game._id,
      playedAt: fromB.playedAt,
      entries: fromB.entries,
      status: "in_progress",
    });

    expect(cell(scoreId, a._id, c0)).not.toBe(5);
    expect(cell(scoreId, b._id, c1)).toBe(7);
  });
});
