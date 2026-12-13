import { describe, expect, it } from "vitest";
import {
  GAME_ICON_STYLE,
  SEED_GAME_COLORS,
  colorFromName,
  contrastTextColor,
  gameInitials,
  readableInkColor,
  resolveGameAccent,
} from "./artConfig";
import { SEED_GAMES } from "./seedGames";

describe("game initials icons", () => {
  it("defaults to initials style", () => {
    expect(GAME_ICON_STYLE).toBe("initials");
  });

  it("uses short initials for known titles", () => {
    expect(gameInitials("7 Wonders Duel")).toBe("7WD");
    expect(gameInitials("Hand & Foot")).toBe("H&F");
    expect(gameInitials("Ticket to Ride")).toBe("TTR");
    expect(gameInitials("Lost Cities")).toBe("LC");
    expect(gameInitials("Catan")).toBe("CAT");
    expect(gameInitials("Jaipur")).toBe("JAI");
    expect(gameInitials("Five Crowns")).toBe("5C");
  });

  it("keeps initials to at most 3 characters", () => {
    for (const game of SEED_GAMES) {
      expect(gameInitials(game.name).length).toBeGreaterThanOrEqual(2);
      expect(gameInitials(game.name).length).toBeLessThanOrEqual(3);
    }
    expect(gameInitials("The Legend of Zelda Breath of the Wild").length).toBe(
      3,
    );
  });

  it("stores cover-derived accent colors on every seed game", () => {
    for (const game of SEED_GAMES) {
      expect(game.accentColor).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(SEED_GAME_COLORS[game.name]?.accentColor).toBe(game.accentColor);
      expect(contrastTextColor(game.accentColor!)).toMatch(/^#(111111|ffffff)$/);
    }
  });

  it("derives a stable color from a custom name", () => {
    expect(colorFromName("Azul")).toBe(colorFromName("Azul"));
    expect(colorFromName("Azul")).not.toBe(colorFromName("Wingspan"));
    expect(resolveGameAccent("Azul").bg).toBe(colorFromName("Azul"));
  });

  it("darkens very light colors for ink on a light page", () => {
    const chartreuse = readableInkColor("#dfff00");
    expect(chartreuse).not.toBe("#dfff00");
    expect(chartreuse.toLowerCase()).toMatch(/^#[0-9a-f]{6}$/);
    // Dark green stays as-is (already readable as text).
    expect(readableInkColor("#1b7f4a").toLowerCase()).toBe("#1b7f4a");
  });
});
