import { describe, expect, it } from "vitest";
import { formatDraftStarted, formatHistoryDate } from "./dates";

const utc = { locale: "en-US", timeZone: "UTC" } as const;
const noonUtc = Date.UTC(2024, 0, 15, 18, 35, 0);

describe("date formatting", () => {
  it("formats history dates with weekday, month, day, and year", () => {
    expect(formatHistoryDate(noonUtc, utc)).toBe("Mon, Jan 15, 2024");
  });

  it("formats in-progress draft start dates", () => {
    expect(formatDraftStarted(noonUtc, utc)).toBe("Started Jan 15");
  });
});
