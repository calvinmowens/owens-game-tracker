import { describe, expect, it } from "vitest";
import { formatOtherPlayersActive } from "./useSaveIndicator";

describe("formatOtherPlayersActive", () => {
  it("returns empty when nobody else is active", () => {
    expect(formatOtherPlayersActive(0)).toBe("");
    expect(formatOtherPlayersActive(-1)).toBe("");
  });

  it("uses singular and plural correctly", () => {
    expect(formatOtherPlayersActive(1)).toBe(" · 1 other player active");
    expect(formatOtherPlayersActive(2)).toBe(" · 2 other players active");
  });
});
