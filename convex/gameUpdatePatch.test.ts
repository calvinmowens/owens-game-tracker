import { describe, expect, it } from "vitest";
import { buildGameUpdatePatch, tiebreakerForInsert } from "./gameUpdatePatch";

const existing = {
  components: ["Blue cards", "Military"],
  tiebreakerComponent: "Blue cards",
};

describe("buildGameUpdatePatch", () => {
  it("sets a valid tiebreaker string on the patch", () => {
    const patch = buildGameUpdatePatch(existing, {
      tiebreakerComponent: "Military",
    });
    expect(patch.tiebreakerComponent).toBe("Military");
  });

  it("unsets tiebreaker when arg is null (never patches null)", () => {
    const patch = buildGameUpdatePatch(existing, {
      tiebreakerComponent: null,
    });
    expect(patch.tiebreakerComponent).toBeUndefined();
  });

  it("unsets when tiebreaker is not in the component list", () => {
    const patch = buildGameUpdatePatch(existing, {
      tiebreakerComponent: "Missing line",
    });
    expect(patch.tiebreakerComponent).toBeUndefined();
  });

  it("clears stale tiebreaker when components no longer include it", () => {
    const patch = buildGameUpdatePatch(existing, {
      components: ["Points only"],
    });
    expect(patch.components).toEqual(["Points only"]);
    expect(patch.tiebreakerComponent).toBeUndefined();
  });

  it("drops undefined fields from the patch shape", () => {
    const patch = buildGameUpdatePatch(existing, {
      name: "Renamed",
      notes: undefined,
    });
    expect(patch).toEqual({ name: "Renamed" });
  });
});

describe("tiebreakerForInsert", () => {
  it("returns trimmed tiebreaker when it matches a component", () => {
    expect(
      tiebreakerForInsert([" Blue cards ", "Military"], " Blue cards "),
    ).toBe("Blue cards");
  });

  it("returns undefined for null or invalid tiebreaker", () => {
    expect(tiebreakerForInsert(["Points"], null)).toBeUndefined();
    expect(tiebreakerForInsert(["Points"], "Blue cards")).toBeUndefined();
  });
});