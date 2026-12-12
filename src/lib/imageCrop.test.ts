import { describe, expect, it } from "vitest";
import { assertPlayerPhotoFile, PLAYER_PHOTO_MAX_BYTES } from "./imageCrop";

describe("assertPlayerPhotoFile", () => {
  it("rejects oversized files", () => {
    const file = new File([new Uint8Array(10)], "big.jpg", {
      type: "image/jpeg",
    });
    Object.defineProperty(file, "size", { value: PLAYER_PHOTO_MAX_BYTES + 1 });
    expect(() => assertPlayerPhotoFile(file)).toThrow(/2\.5 MB/);
  });

  it("rejects non-image types", () => {
    const file = new File(["x"], "notes.txt", { type: "text/plain" });
    expect(() => assertPlayerPhotoFile(file)).toThrow(/image file/);
  });

  it("allows jpeg", () => {
    const file = new File([new Uint8Array(8)], "ok.jpg", {
      type: "image/jpeg",
    });
    expect(() => assertPlayerPhotoFile(file)).not.toThrow();
  });
});
