import { describe, expect, it } from "vitest";
import { readableInkColor } from "../data/artConfig";
import {
  defaultPlayerColor,
  normalizeHexColor,
  resolvePlayerColor,
} from "./playerColor";

describe("playerColor", () => {
  it("defaults first two players to black and green", () => {
    expect(defaultPlayerColor(0)).toBe("#1a1a1a");
    expect(defaultPlayerColor(1)).toBe("#2d6a4f");
  });

  it("resolves valid hex and falls back otherwise", () => {
    expect(resolvePlayerColor("#db2777", 0)).toBe("#db2777");
    expect(resolvePlayerColor("nope", 1)).toBe("#2d6a4f");
    expect(resolvePlayerColor(undefined, 0)).toBe("#1a1a1a");
  });

  it("normalizes 3-digit and bare hex", () => {
    expect(normalizeHexColor("#abc")).toBe("#aabbcc");
    expect(normalizeHexColor("A1B2C3")).toBe("#a1b2c3");
    expect(normalizeHexColor("bad")).toBeNull();
  });

  it("darkens light resolved colors so ink stays readable", () => {
    const ink = readableInkColor(resolvePlayerColor("#facc15", 0));
    expect(ink.toLowerCase()).toMatch(/^#[0-9a-f]{6}$/);
    expect(ink.toLowerCase()).not.toBe("#facc15");
    expect(readableInkColor(resolvePlayerColor("#1a1a1a")).toLowerCase()).toBe(
      "#1a1a1a",
    );
  });
});
