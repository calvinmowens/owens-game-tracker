import { describe, expect, it } from "vitest";
import {
  APP_TIME_ZONE,
  calendarDateInTimeZone,
  compareScoresByDatetime,
  formatDraftStarted,
  formatHistoryDate,
  midnightEtMs,
  noonEtMs,
  sortScoresByDatetime,
  startedAtForDateEdit,
  todayDateInTimeZone,
  zonedWallTimeToUtcMs,
} from "./dates";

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

describe("America/New_York calendar helpers", () => {
  it("uses ET for todayDate, not UTC, around a UTC-midnight edge", () => {
    // 2024-01-15 02:30 UTC = still Jan 14 evening in ET (EST, UTC-5).
    const jan14EveningEt = Date.UTC(2024, 0, 15, 2, 30, 0);
    expect(todayDateInTimeZone(jan14EveningEt)).toBe("2024-01-14");
    expect(calendarDateInTimeZone(jan14EveningEt, "UTC")).toBe("2024-01-15");
  });

  it("maps wall midnight ET to the correct UTC instant (EST)", () => {
    // Jan 15 2024 midnight EST = 05:00 UTC.
    expect(midnightEtMs("2024-01-15")).toBe(Date.UTC(2024, 0, 15, 5, 0, 0));
    expect(calendarDateInTimeZone(midnightEtMs("2024-01-15"))).toBe(
      "2024-01-15",
    );
  });

  it("maps wall noon ET to the correct UTC instant (EST)", () => {
    expect(noonEtMs("2024-01-15")).toBe(Date.UTC(2024, 0, 15, 17, 0, 0));
  });

  it("handles DST spring-forward (2024-03-10) midnight and noon ET", () => {
    // Before 2am clocks jump; midnight EDT does not exist as a skipped hour —
    // midnight still lands on EST (UTC-5) that morning, then noon is EDT (UTC-4).
    const midnight = midnightEtMs("2024-03-10");
    const noon = noonEtMs("2024-03-10");
    expect(calendarDateInTimeZone(midnight)).toBe("2024-03-10");
    expect(calendarDateInTimeZone(noon)).toBe("2024-03-10");
    expect(midnight).toBe(Date.UTC(2024, 2, 10, 5, 0, 0)); // EST
    expect(noon).toBe(Date.UTC(2024, 2, 10, 16, 0, 0)); // EDT
  });

  it("handles DST fall-back (2024-11-03) midnight and noon ET", () => {
    const midnight = midnightEtMs("2024-11-03");
    const noon = noonEtMs("2024-11-03");
    expect(calendarDateInTimeZone(midnight)).toBe("2024-11-03");
    expect(calendarDateInTimeZone(noon)).toBe("2024-11-03");
    // Nov 3 2024 midnight is still EDT (UTC-4); noon is EST (UTC-5).
    expect(midnight).toBe(Date.UTC(2024, 10, 3, 4, 0, 0));
    expect(noon).toBe(Date.UTC(2024, 10, 3, 17, 0, 0));
  });

  it("round-trips an arbitrary ET wall time through zonedWallTimeToUtcMs", () => {
    const ts = zonedWallTimeToUtcMs("2024-07-04", 18, 30, 0, APP_TIME_ZONE);
    expect(calendarDateInTimeZone(ts)).toBe("2024-07-04");
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: APP_TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(ts));
    const hour = parts.find((p) => p.type === "hour")?.value;
    const minute = parts.find((p) => p.type === "minute")?.value;
    expect(hour).toBe("18");
    expect(minute).toBe("30");
  });
});

describe("startedAtForDateEdit", () => {
  it("sets midnight ET when moving to an earlier calendar date", () => {
    const previousPlayedAt = noonEtMs("2024-06-10");
    expect(
      startedAtForDateEdit({
        previousPlayedAt,
        nextYmd: "2024-06-08",
        previousStartedAt: previousPlayedAt + 3_600_000,
      }),
    ).toBe(midnightEtMs("2024-06-08"));
  });

  it("does not change startedAt when moving to the same or later date", () => {
    const previousPlayedAt = noonEtMs("2024-06-10");
    expect(
      startedAtForDateEdit({
        previousPlayedAt,
        nextYmd: "2024-06-10",
        previousStartedAt: 1,
      }),
    ).toBeUndefined();
    expect(
      startedAtForDateEdit({
        previousPlayedAt,
        nextYmd: "2024-06-12",
        previousStartedAt: 1,
      }),
    ).toBeUndefined();
  });
});

describe("compareScoresByDatetime", () => {
  it("orders by ET calendar date first, then startedAt", () => {
    const olderDay = {
      _id: "a",
      playedAt: noonEtMs("2024-01-10"),
      startedAt: midnightEtMs("2024-01-10") + 20 * 3_600_000,
    };
    const newerDayEarlierStart = {
      _id: "b",
      playedAt: noonEtMs("2024-01-11"),
      startedAt: midnightEtMs("2024-01-11") + 1 * 3_600_000,
    };
    const newerDayLaterStart = {
      _id: "c",
      playedAt: noonEtMs("2024-01-11"),
      startedAt: midnightEtMs("2024-01-11") + 15 * 3_600_000,
    };
    expect(
      sortScoresByDatetime([
        olderDay,
        newerDayEarlierStart,
        newerDayLaterStart,
      ]).map((s) => s._id),
    ).toEqual(["c", "b", "a"]);
  });

  it("falls back to playedAt when startedAt is missing (legacy rows)", () => {
    const early = { _id: "early", playedAt: 1_000 };
    const late = { _id: "late", playedAt: 2_000 };
    expect(compareScoresByDatetime(early, late)).toBeGreaterThan(0);
    expect(sortScoresByDatetime([early, late]).map((s) => s._id)).toEqual([
      "late",
      "early",
    ]);
  });

  it("keeps same-day legacy ordering stable via playedAt then _id", () => {
    const day = noonEtMs("2024-02-01");
    const a = { _id: "score-a", playedAt: day };
    const b = { _id: "score-b", playedAt: day };
    expect(sortScoresByDatetime([a, b]).map((s) => s._id)).toEqual([
      "score-b",
      "score-a",
    ]);
  });
});
