import { describe, expect, it } from "vitest";
import {
  comparePlayersByDisplayOrder,
  DEFAULT_HOUSEHOLD_PLAYER_NAMES,
  sortPlayersByDisplayOrder,
} from "./playerOrder";

describe("playerOrder", () => {
  it("lists household defaults as Jenna then Calvin", () => {
    expect(DEFAULT_HOUSEHOLD_PLAYER_NAMES).toEqual(["Jenna", "Calvin"]);
  });

  it("sorts Jenna before Calvin and others alphabetically after", () => {
    const shuffled = [
      { name: "Zoe", _id: "z" },
      { name: "Calvin", _id: "c" },
      { name: "Jenna", _id: "j" },
      { name: "Alex", _id: "a" },
    ];
    expect(sortPlayersByDisplayOrder(shuffled).map((p) => p.name)).toEqual([
      "Jenna",
      "Calvin",
      "Alex",
      "Zoe",
    ]);
  });

  it("comparePlayersByDisplayOrder is stable for same rank", () => {
    expect(
      comparePlayersByDisplayOrder({ name: "Amy" }, { name: "Bob" }),
    ).toBeLessThan(0);
  });
});
