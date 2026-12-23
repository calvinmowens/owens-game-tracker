/** @vitest-environment jsdom */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalDataProvider } from "../data/DataProvider";
import { ManageGamesScreen } from "./ManageGamesScreen";

function renderSettings() {
  return render(
    <MemoryRouter>
      <LocalDataProvider>
        <ManageGamesScreen />
      </LocalDataProvider>
    </MemoryRouter>,
  );
}

function gameRow(name: string) {
  const label = screen.getByText(name);
  const row = label.closest(".manage-row");
  if (!row) throw new Error(`Missing manage row for ${name}`);
  return row as HTMLElement;
}

describe("ManageGamesScreen game editor placement", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("opens Edit game directly under the chosen game row", () => {
    renderSettings();

    fireEvent.click(
      within(gameRow("Ticket to Ride")).getByRole("button", { name: "Edit" }),
    );

    const heading = screen.getByRole("heading", { name: "Edit game" });
    const ticketRow = gameRow("Ticket to Ride");
    const jaipurRow = gameRow("Jaipur");

    expect(
      ticketRow.compareDocumentPosition(heading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      jaipurRow.compareDocumentPosition(heading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(heading.closest(".manage-edit-item")).toBeTruthy();
    expect(
      ticketRow.compareDocumentPosition(heading.closest(".manage-edit-item")!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("lets a game pick and reorder tiebreaker components", async () => {
    renderSettings();

    fireEvent.click(
      within(gameRow("7 Wonders Duel")).getByRole("button", { name: "Edit" }),
    );

    const add = screen.getByLabelText("Add tiebreaker component");
    fireEvent.change(add, { target: { value: "Blue cards" } });
    fireEvent.change(screen.getByLabelText("Add tiebreaker component"), {
      target: { value: "Coins (VP)" },
    });

    expect(screen.getByText("1. Blue cards")).toBeTruthy();
    expect(screen.getByText("2. Coins (VP)")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Move Coins (VP) up" }));
    expect(screen.getByText("1. Coins (VP)")).toBeTruthy();
    expect(screen.getByText("2. Blue cards")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Save game" }));
    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Edit game" })).toBeNull();
    });
    fireEvent.click(
      within(gameRow("7 Wonders Duel")).getByRole("button", { name: "Edit" }),
    );
    expect(screen.getByText("1. Coins (VP)")).toBeTruthy();
    expect(screen.getByText("2. Blue cards")).toBeTruthy();
  });

  it("keeps the New game form at the top of Settings", () => {
    renderSettings();

    fireEvent.click(screen.getByRole("button", { name: "Add game" }));

    const heading = screen.getByRole("heading", { name: "New game" });
    const firstRow = gameRow("7 Wonders Duel");
    expect(
      heading.compareDocumentPosition(firstRow) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(heading.closest(".manage-edit-item")).toBeNull();
  });
});
