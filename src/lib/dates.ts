/**
 * Display-date helpers — pure so History/Log formatting can be unit tested.
 * Callers that omit locale/timeZone keep the browser's local defaults.
 */

export type DateFormatOptions = {
  locale?: Intl.LocalesArgument;
  timeZone?: string;
};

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
