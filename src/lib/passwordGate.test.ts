import { describe, expect, it } from "vitest";
import { sha256Hex } from "./passwordGate";

describe("passwordGate hashing", () => {
  it("hashes stably with SHA-256 hex", async () => {
    const a = await sha256Hex("household");
    const b = await sha256Hex("household");
    const c = await sha256Hex("other");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });
});
