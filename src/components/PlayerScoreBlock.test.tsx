/** @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlayerScoreBlock } from "./PlayerScoreBlock";

const player = { _id: "c", name: "Calvin" };

describe("PlayerScoreBlock", () => {
  it("shows total when collapsed and hides score fields", () => {
    render(
      <PlayerScoreBlock
        player={player}
        total={42}
        isWinner
        instantVictory={null}
        components={["Round 1", "Round 2"]}
        values={{ "Round 1": 10, "Round 2": 32 }}
        defaultExpanded={false}
        onChange={() => {}}
      />,
    );

    expect(screen.getByText("Total: 42")).toBeTruthy();
    expect(screen.queryByText("Round 1")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Calvin, Total: 42" }),
    );
    expect(screen.getByText("Round 1")).toBeTruthy();
  });

  it("defaults to expanded and shows down chevron when open", () => {
    const { container } = render(
      <PlayerScoreBlock
        player={player}
        total={0}
        isWinner={false}
        instantVictory={null}
        components={["Points"]}
        values={{ Points: 0 }}
        onChange={() => {}}
      />,
    );

    expect(screen.getByText("Points")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Calvin, Total: 0" }).getAttribute(
        "aria-expanded",
      ),
    ).toBe("true");
    expect(container.querySelector(".lucide-chevron-down")).toBeTruthy();
    expect(container.querySelector(".lucide-chevron-right")).toBeNull();
  });

  it("shows right chevron when collapsed", () => {
    const { container } = render(
      <PlayerScoreBlock
        player={player}
        total={7}
        isWinner={false}
        instantVictory={null}
        components={["Points"]}
        values={{ Points: 7 }}
        defaultExpanded={false}
        onChange={() => {}}
      />,
    );

    expect(container.querySelector(".lucide-chevron-right")).toBeTruthy();
    expect(container.querySelector(".lucide-chevron-down")).toBeNull();
  });
});
