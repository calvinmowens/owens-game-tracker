/** @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Game, Player, Score } from "../data/types";
import { ResumeDraftModal } from "./ResumeDraftModal";

const game: Game = {
  _id: "g1",
  name: "Hand & Foot",
  components: ["Round 1"],
  minPlayers: 2,
  maxPlayers: 4,
  winnerRule: "highest",
};

const players: Player[] = [
  { _id: "j", name: "Jenna" },
  { _id: "c", name: "Calvin" },
];

const draft: Score = {
  _id: "draft-1",
  gameId: "g1",
  playedAt: Date.UTC(2025, 0, 15, 17, 0, 0),
  status: "in_progress",
  entries: [
    { playerId: "c", componentScores: { "Round 1": 0 }, total: 0 },
    { playerId: "j", componentScores: { "Round 1": 0 }, total: 0 },
  ],
  winnerIds: [],
};

describe("ResumeDraftModal", () => {
  it("calls handlers and exposes dialog semantics", () => {
    const onResume = vi.fn();
    const onStartNew = vi.fn();
    const onDismiss = vi.fn();
    render(
      <ResumeDraftModal
        game={game}
        draft={draft}
        players={players}
        onResume={onResume}
        onStartNew={onStartNew}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText(/Resume Hand & Foot/)).toBeTruthy();
    expect(screen.getByText(/Jenna, Calvin/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Resume game" }));
    expect(onResume).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Start new game anyway" }),
    );
    expect(onStartNew).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
