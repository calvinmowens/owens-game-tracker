import { afterEach, describe, expect, it } from "vitest";
import {
  clearDraftCreateCache,
  ensureDraftCreate,
  releaseDraftCreate,
} from "./draftAutosave";

describe("ensureDraftCreate", () => {
  afterEach(() => {
    clearDraftCreateCache();
  });

  it("runs create once per sessionKey", async () => {
    let creates = 0;
    const create = async () => {
      creates += 1;
      return "score-1";
    };

    const [a, b] = await Promise.all([
      ensureDraftCreate("new:game", create),
      ensureDraftCreate("new:game", create),
    ]);

    expect(a).toBe("score-1");
    expect(b).toBe("score-1");
    expect(creates).toBe(1);
  });

  it("retries after a failed create", async () => {
    let creates = 0;
    await expect(
      ensureDraftCreate("new:game", async () => {
        creates += 1;
        throw new Error("offline");
      }),
    ).rejects.toThrow("offline");

    const id = await ensureDraftCreate("new:game", async () => {
      creates += 1;
      return "score-2";
    });

    expect(id).toBe("score-2");
    expect(creates).toBe(2);
  });

  it("creates again after releaseDraftCreate", async () => {
    let creates = 0;
    const create = async () => {
      creates += 1;
      return `score-${creates}`;
    };

    expect(await ensureDraftCreate("new:game", create)).toBe("score-1");
    releaseDraftCreate("new:game");
    expect(await ensureDraftCreate("new:game", create)).toBe("score-2");
  });
});
