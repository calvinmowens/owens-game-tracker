/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from "vitest";
import { resolveGameIconDisplay } from "./artConfig";
import { localApi } from "./localStore";

describe("localStore game icon upload", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists the icon as a data URL that replaces the seed glyph", async () => {
    const jaipur = localApi.listGames().find((g) => g.name === "Jaipur")!;
    const icon = new Blob([new Uint8Array([1, 2, 3])], { type: "image/webp" });

    await localApi.uploadGameIcon(jaipur._id, icon);

    const saved = localApi.getGame(jaipur._id)!;
    expect(saved.imageUrl).toBe("data:image/webp;base64,AQID");
    expect(
      resolveGameIconDisplay(saved.name, saved.imageUrl, saved.accentColor),
    ).toEqual({ kind: "image", src: "data:image/webp;base64,AQID" });
  });
});
