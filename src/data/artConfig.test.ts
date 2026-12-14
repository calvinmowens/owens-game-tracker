import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  FALLBACK_GAME_GLYPH,
  GAME_ICON_STYLE,
  SEED_GAME_COLORS,
  SEED_GAME_GLYPHS,
  canonicalGameName,
  colorFromName,
  contrastTextColor,
  gameGlyphPath,
  gameInitials,
  hasSeedGlyph,
  readableInkColor,
  resolveGameAccent,
} from "./artConfig";
import { SEED_GAMES } from "./seedGames";

const iconsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../public/games/icons",
);

describe("game glyph icons", () => {
  it("defaults to glyph style", () => {
    expect(GAME_ICON_STYLE).toBe("glyph");
  });

  it("maps every seed game to a glyph PNG on disk", () => {
    for (const game of SEED_GAMES) {
      expect(SEED_GAME_GLYPHS.has(game.name), game.name).toBe(true);
      const url = gameGlyphPath(game.name);
      expect(url).toMatch(/^\/games\/icons\/.+\.png$/);
      const file = path.join(iconsDir, path.basename(url));
      expect(existsSync(file), file).toBe(true);
    }
    expect(existsSync(path.join(iconsDir, "fallback.png"))).toBe(true);
    expect(FALLBACK_GAME_GLYPH).toBe("/games/icons/fallback.png");
  });

  it("keeps UUID source assets for all eleven provided icons", () => {
    const sourceDir = path.join(iconsDir, "source");
    const expected = [
      "ac2b9067-2c06-49ee-9db8-d0c97db9d909.png",
      "276eb1e0-1561-4111-be2c-12e8f4607fd3.png",
      "e43e33e1-3fa8-4726-99b7-2dd1760e4010.png",
      "5b92eeba-802a-40e8-8e06-56357d624dfc.png",
      "83137bec-e754-435c-a70a-6d960b69386c.png",
      "fe1e473d-d799-439f-8543-5b9e093857c4.png",
      "d559b763-d48f-4752-837f-277d978fc9b4.png",
      "8433ad30-9a7e-4ed8-8941-452455322467.png",
      "ca72324e-86a3-43a6-ad81-ccc129dcc170.png",
      "1c60d067-d4fc-40fe-9a5d-053be0ea813b.png",
      "5ab7c422-d5fb-4b9d-b69e-1f4147340fbb.png",
    ];
    for (const file of expected) {
      expect(existsSync(path.join(sourceDir, file)), file).toBe(true);
    }
  });

  it("stores glyph-background accent colors on every seed game", () => {
    for (const game of SEED_GAMES) {
      expect(game.accentColor).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(SEED_GAME_COLORS[game.name]?.accentColor).toBe(game.accentColor);
      expect(contrastTextColor(game.accentColor!)).toBe(
        SEED_GAME_COLORS[game.name].textColor,
      );
    }
  });

  it("maps legacy Oasis title to Desperate Oasis glyph + accent", () => {
    expect(canonicalGameName("Oasis")).toBe("Desperate Oasis");
    expect(hasSeedGlyph("Oasis")).toBe(true);
    expect(gameGlyphPath("Oasis")).toBe("/games/icons/desperate-oasis.png");
    expect(gameGlyphPath("Desperate Oasis")).toBe(
      "/games/icons/desperate-oasis.png",
    );
    expect(resolveGameAccent("Oasis").bg).toBe(
      SEED_GAME_COLORS["Desperate Oasis"].accentColor,
    );
    expect(
      existsSync(path.join(iconsDir, "desperate-oasis.png")),
    ).toBe(true);
  });
});

describe("game initials helpers", () => {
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
