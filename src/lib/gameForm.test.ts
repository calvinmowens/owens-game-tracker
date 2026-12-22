import { describe, expect, it } from "vitest";
import { prepareGameInput } from "./gameForm";
import type { GameInput } from "../data/types";

const base = (): GameInput => ({
  name: "Test",
  components: ["Points"],
  minPlayers: 2,
  maxPlayers: 2,
  winnerRule: "highest",
});

describe("prepareGameInput", () => {
  it("trims component names", () => {
    const form: GameInput = {
      ...base(),
      components: [" Blue cards ", "Military"],
    };
    const cleaned = prepareGameInput(form);
    expect(cleaned?.components).toEqual(["Blue cards", "Military"]);
  });

  it("returns null when every component is blank", () => {
    const form: GameInput = {
      ...base(),
      components: ["   "],
    };
    expect(prepareGameInput(form)).toBeNull();
  });
});
