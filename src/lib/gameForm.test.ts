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

describe("prepareGameInput tiebreaker", () => {
  it("keeps tiebreaker when dropdown value matches trimmed components", () => {
    const form: GameInput = {
      ...base(),
      components: [" Blue cards ", "Military"],
      tiebreakerComponent: "Blue cards",
    };
    const cleaned = prepareGameInput(form);
    expect(cleaned?.tiebreakerComponent).toBe("Blue cards");
    expect(cleaned?.components).toEqual(["Blue cards", "Military"]);
  });

  it("drops tiebreaker when it is not among trimmed components", () => {
    const form: GameInput = {
      ...base(),
      components: ["Points"],
      tiebreakerComponent: "Blue cards",
    };
    expect(prepareGameInput(form)?.tiebreakerComponent).toBeUndefined();
  });

  it("returns null when every component is blank", () => {
    const form: GameInput = {
      ...base(),
      components: ["   "],
    };
    expect(prepareGameInput(form)).toBeNull();
  });
});