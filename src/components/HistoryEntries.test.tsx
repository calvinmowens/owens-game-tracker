/** @vitest-environment jsdom */
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HistoryEntries } from "./HistoryEntries";

const rows = [
  {
    playerId: "j",
    name: "Jenna",
    total: 82,
    won: false,
    instantVictory: null,
  },
  {
    playerId: "c",
    name: "Calvin",
    total: 51,
    won: true,
    instantVictory: "Military victory",
  },
];

describe("HistoryEntries layout", () => {
  it("keeps three grid children so an instant-victory badge cannot widen the avatar column", () => {
    const { container, getByText } = render(<HistoryEntries entries={rows} />);
    const items = container.querySelectorAll(".history-entries > li");
    expect(items).toHaveLength(2);
    for (const li of items) {
      expect(li.children).toHaveLength(3);
      expect(li.children[1].className).toContain("history-entry__name");
      expect(li.children[2].className).toContain("history-entry__end");
    }
    const badge = getByText("Military victory");
    expect(badge.closest(".history-entry__end")).toBeTruthy();
    expect(badge.closest("li")?.querySelector(".history-entry__name")?.textContent).toBe(
      "Calvin",
    );
  });
});
