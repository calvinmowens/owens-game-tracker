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
  isUploadedGameIconUrl,
  readableInkColor,
  resolveGameAccent,
  resolveGameIconDisplay,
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

describe("game icon display", () => {
  const uploaded = "data:image/webp;base64,UklGRg==";

  it("treats data, blob, and http(s) URLs as uploaded icons", () => {
    expect(isUploadedGameIconUrl(uploaded)).toBe(true);
    expect(isUploadedGameIconUrl("blob:http://localhost:5173/abc")).toBe(true);
    expect(
      isUploadedGameIconUrl("https://happy-otter-1.convex.cloud/api/storage/x"),
    ).toBe(true);
    expect(
      isUploadedGameIconUrl("http://127.0.0.1:3210/api/storage/x"),
    ).toBe(true);
  });

  it("does not treat bundled art paths as uploaded icons", () => {
    expect(isUploadedGameIconUrl(undefined)).toBe(false);
    expect(isUploadedGameIconUrl("")).toBe(false);
    expect(isUploadedGameIconUrl("/games/jaipur.png")).toBe(false);
    expect(isUploadedGameIconUrl("/games/icons/jaipur.png")).toBe(false);
    expect(isUploadedGameIconUrl("/games/fallback.png")).toBe(false);
  });

  it("shows an uploaded icon instead of the seed glyph", () => {
    expect(resolveGameIconDisplay("Jaipur", uploaded)).toEqual({
      kind: "image",
      src: uploaded,
    });
  });

  it("keeps the seed glyph when the seed game has only bundled cover art", () => {
    expect(resolveGameIconDisplay("Jaipur", "/games/jaipur.png")).toEqual({
      kind: "image",
      src: "/games/icons/jaipur.png",
    });
  });

  it("uses an /games/icons/ path for a non-seed game", () => {
    expect(resolveGameIconDisplay("Azul", "/games/icons/azul.png")).toEqual({
      kind: "image",
      src: "/games/icons/azul.png",
    });
  });

  it("falls back to initials for a custom game without an upload", () => {
    expect(
      resolveGameIconDisplay("Azul", "/games/fallback.png", "#123456"),
    ).toEqual({
      kind: "initials",
      initials: "AZU",
      bg: "#123456",
      fg: "#ffffff",
    });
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

    expect(readableInkColor("#1b7f4a").toLowerCase()).toBe("#1b7f4a");
  });
});
