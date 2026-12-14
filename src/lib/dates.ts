/**
 * Display-date helpers + America/New_York (ET) calendar/time utilities.
 * Pure so History/Log formatting and sort keys can be unit tested.
 * Callers that omit locale/timeZone keep the browser's local defaults.
 */

export type DateFormatOptions = {
  locale?: Intl.LocalesArgument;
  timeZone?: string;
};

/** App canonical zone for play dates and startedAt midnight resets. */
export const APP_TIME_ZONE = "America/New_York";

function withZone(
  extra: Intl.DateTimeFormatOptions,
  options?: DateFormatOptions,
): Intl.DateTimeFormatOptions {
  return {
    ...extra,
    ...(options?.timeZone ? { timeZone: options.timeZone } : {}),
  };
}

/** History list date, e.g. "Mon, Jan 15, 2024". */
export function formatHistoryDate(
  ts: number,
  options?: DateFormatOptions,
): string {
  return new Date(ts).toLocaleDateString(
    options?.locale,
    withZone(
      {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      },
      options,
    ),
  );
}

/** In-progress card on Log, e.g. "Started Jan 15". */
export function formatDraftStarted(
  ts: number,
  options?: DateFormatOptions,
): string {
  const when = new Date(ts).toLocaleDateString(
    options?.locale,
    withZone({ month: "short", day: "numeric" }, options),
  );
  return `Started ${when}`;
}

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function zonedParts(ts: number, timeZone: string): ZonedParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = fmt.formatToParts(new Date(ts));
  const get = (type: Intl.DateTimeFormatPartTypes) => {
    const value = parts.find((p) => p.type === type)?.value;
    if (value === undefined) throw new Error(`Missing part: ${type}`);
    return Number(value);
  };
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** Calendar YYYY-MM-DD in an IANA time zone (default America/New_York). */
export function calendarDateInTimeZone(
  ts: number,
  timeZone: string = APP_TIME_ZONE,
): string {
  const { year, month, day } = zonedParts(ts, timeZone);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Today's calendar date in America/New_York (or another zone). */
export function todayDateInTimeZone(
  now: number = Date.now(),
  timeZone: string = APP_TIME_ZONE,
): string {
  return calendarDateInTimeZone(now, timeZone);
}

/**
 * Epoch ms for hour:minute:second on YYYY-MM-DD in `timeZone`.
 * Uses iterative correction so DST spring-forward / fall-back edges stay correct.
 */
export function zonedWallTimeToUtcMs(
  ymd: string,
  hour: number,
  minute: number,
  second: number,
  timeZone: string = APP_TIME_ZONE,
): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) throw new Error(`Invalid date: ${ymd}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  // Initial guess: treat the wall time as if it were UTC.
  let guess = Date.UTC(year, month - 1, day, hour, minute, second, 0);
  for (let i = 0; i < 4; i++) {
    const got = zonedParts(guess, timeZone);
    const asUtc = Date.UTC(
      got.year,
      got.month - 1,
      got.day,
      got.hour,
      got.minute,
      got.second,
      0,
    );
    const wanted = Date.UTC(year, month - 1, day, hour, minute, second, 0);
    const delta = wanted - asUtc;
    if (delta === 0) break;
    guess += delta;
  }
  return guess;
}

/** 12:00:00.000 AM (midnight) of YYYY-MM-DD in America/New_York. */
export function midnightEtMs(ymd: string): number {
  return zonedWallTimeToUtcMs(ymd, 0, 0, 0, APP_TIME_ZONE);
}

/**
 * Noon ET for a calendar date — stable `playedAt` for date-only fields so the
 * day does not flip when formatted in nearby zones.
 */
export function noonEtMs(ymd: string): number {
  return zonedWallTimeToUtcMs(ymd, 12, 0, 0, APP_TIME_ZONE);
}

export type ScoreDatetimeFields = {
  _id?: string;
  playedAt: number;
  /** Hidden start timestamp; missing on legacy/historical rows. */
  startedAt?: number;
};

/**
 * Newest first: calendar date (ET) descending, then startedAt (or playedAt
 * when startedAt is missing) descending. `_id` is a final stable tiebreak.
 */
export function compareScoresByDatetime(
  a: ScoreDatetimeFields,
  b: ScoreDatetimeFields,
): number {
  const dateA = calendarDateInTimeZone(a.playedAt);
  const dateB = calendarDateInTimeZone(b.playedAt);
  if (dateA !== dateB) return dateB.localeCompare(dateA);
  const timeA = a.startedAt ?? a.playedAt;
  const timeB = b.startedAt ?? b.playedAt;
  if (timeA !== timeB) return timeB - timeA;
  if (a._id && b._id) return b._id.localeCompare(a._id);
  return 0;
}

export function sortScoresByDatetime<T extends ScoreDatetimeFields>(
  scores: T[],
): T[] {
  return [...scores].sort(compareScoresByDatetime);
}

/**
 * When the user picks an earlier calendar date, reset startedAt to midnight ET
 * of that date. Same/later dates leave startedAt unchanged (undefined = no patch).
 */
export function startedAtForDateEdit(opts: {
  previousPlayedAt: number;
  nextYmd: string;
  previousStartedAt?: number;
}): number | undefined {
  const prevYmd = calendarDateInTimeZone(opts.previousPlayedAt);
  if (opts.nextYmd < prevYmd) {
    return midnightEtMs(opts.nextYmd);
  }
  return undefined;
}
