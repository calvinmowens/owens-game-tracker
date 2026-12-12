import { describe, expect, it } from "vitest";
import { isUnknownColorArgError } from "./playerColorStore";

describe("isUnknownColorArgError", () => {
  it("detects Convex argument validation failures mentioning color", () => {
    expect(
      isUnknownColorArgError(
        new Error(
          "ArgumentValidationError: Object contains extra field `color` that is not in the validator.",
        ),
      ),
    ).toBe(true);
    expect(isUnknownColorArgError(new Error("Network offline"))).toBe(false);
  });
});
