import { describe, expect, it } from "vitest";
import {
  IN_PROGRESS_DELETE_DESCRIPTION,
  inProgressDeleteDialogTitle,
} from "./inProgressDeleteDialog";

describe("inProgressDeleteDialog", () => {
  it("includes the game name in the title", () => {
    expect(inProgressDeleteDialogTitle("Catan")).toBe(
      "Delete in-progress Catan?",
    );
  });

  it("describes removing the draft", () => {
    expect(IN_PROGRESS_DELETE_DESCRIPTION).toMatch(/draft/i);
  });
});
