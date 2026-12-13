/**
 * Pure historical-import helpers (RTF/text parsing, date pairing, import keys).
 * Mirrors scripts/historical/parse-scores-rtf.mjs without I/O or Convex.
 */

import { groupScoreComponents } from "./componentScores";

export type ParsedRound =
  | { kind: "split"; books: number; cards: number; total: number }
  | { kind: "pipe-only"; books: number; cards: number; total: number }
  | { kind: "single"; books: null; cards: null; total: number; raw: number }
  | {
      kind: "plus-chain";
      parts: number[];
      fileFinal: number | null;
      raw: string;
    }
  | { kind: "unparsed"; raw: string };

export type ParsedPlayer = {
  rounds: ParsedRound[];
  final: number | null;
};

export type ParsedGame = {
  note: string | null;
  players: Record<string, ParsedPlayer>;
};

const MONTHS: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Sept: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

export function parseNum(tok: string): number {
  return Number.parseInt(String(tok).replace(/,/g, "").replace(/\s/g, ""), 10);
}

export function parseRound(line: string): ParsedRound {
  const s = line.trim();
  let m = /^(-?[\d,]+)\s*\+\s*(-?[\d,]+)\s*(?:\|\s*(-?[\d,]+))?\s*$/.exec(s);
  if (m) {
    const books = parseNum(m[1]!);
    const cards = parseNum(m[2]!);
    const total = m[3] ? parseNum(m[3]) : books + cards;
    return { kind: "split", books, cards, total };
  }
  m = /^(-?[\d,]+)\s*\|\s*(-?[\d,]+)\s*$/.exec(s);
  if (m) {
    const cards = parseNum(m[1]!);
    const total = parseNum(m[2]!);
    return { kind: "pipe-only", books: 0, cards, total };
  }
  m = /^(-?[\d,]+)\s*$/.exec(s);
  if (m) {
    const raw = parseNum(m[1]!);
    return { kind: "single", books: null, cards: null, total: raw, raw };
  }
  const plus = parsePlusChain(s);
  if (plus) return plus;
  return { kind: "unparsed", raw: s };
}

/** `78 + 83 + 75 = 236` or incomplete `61 + 82 +`. */
export function parsePlusChain(s: string): Extract<
  ParsedRound,
  { kind: "plus-chain" }
> | null {
  const cleaned = s.replace(/\u00a0/g, " ").trim();
  if (!cleaned.includes("+")) return null;
  const eq = cleaned.split("=");
  const left = eq[0] ?? "";
  const right = eq[1];
  const fileFinal =
    right != null && right.trim() !== "" ? parseNum(right) : null;
  const tokens = left
    .split("+")
    .map((t) => t.trim())
    .filter((t) => t !== "");
  if (tokens.length < 2) return null;
  const parts = tokens.map(parseNum);
  if (parts.some((n) => Number.isNaN(n))) return null;
  return {
    kind: "plus-chain",
    parts,
    fileFinal: fileFinal != null && Number.isNaN(fileFinal) ? null : fileFinal,
    raw: cleaned,
  };
}

/** Strip RTF control words and return score-sheet lines starting at JENNA. */
export function rtfToLines(raw: string): string[] {
  const text = raw.replace(/\\'([0-9a-fA-F]{2})/g, (_, h: string) =>
    String.fromCharCode(Number.parseInt(h, 16)),
  );
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    let s = line.replace(/\\[a-zA-Z]+-?\d* ?/g, "");
    s = s.replace(/[{}]/g, "").replace(/\u00a0/g, " ").trim();
    s = s.replace(/\s+/g, " ");
    if (s && s !== "\\") out.push(s);
  }
  const start = out.findIndex((l) => l.toUpperCase().startsWith("JENNA"));
  return start >= 0 ? out.slice(start) : out;
}

export function parseGames(lines: string[]): ParsedGame[] {
  const games: ParsedGame[] = [];
  let i = 0;
  let curNote: string | null = null;
  while (i < lines.length) {
    const l = lines[i]!;
    if (/^_+$/.test(l) || l.startsWith("___")) {
      i += 1;
      continue;
    }
    const up = l.toUpperCase().trim();
    if (up.startsWith("JENNA") || up.startsWith("CALVIN")) {
      const game: ParsedGame = { note: curNote, players: {} };
      curNote = null;
      while (
        i < lines.length &&
        !/^_+$/.test(lines[i]!) &&
        !lines[i]!.startsWith("___")
      ) {
        const name = lines[i]!.toUpperCase().trim();
        if (name.startsWith("JENNA") || name.startsWith("CALVIN")) {
          const who = name.startsWith("JENNA") ? "Jenna" : "Calvin";
          i += 1;
          const rounds: ParsedRound[] = [];
          while (
            i < lines.length &&
            !/^_+$/.test(lines[i]!) &&
            !lines[i]!.startsWith("___") &&
            !lines[i]!.toUpperCase().startsWith("JENNA") &&
            !lines[i]!.toUpperCase().startsWith("CALVIN")
          ) {
            if (/\d/.test(lines[i]!) || lines[i]!.trim().startsWith("-")) {
              rounds.push(parseRound(lines[i]!));
              i += 1;
            } else break;
          }
          let body = rounds;
          let final: number | null = null;
          if (
            rounds.length >= 2 &&
            rounds[rounds.length - 1]!.kind === "single"
          ) {
            body = rounds.slice(0, -1);
            const last = rounds[rounds.length - 1]!;
            final = last.kind === "single" ? last.raw : null;
          }
          game.players[who] = { rounds: body, final };
        } else break;
      }
      games.push(game);
    } else {
      curNote = l;
      i += 1;
    }
  }
  return games;
}

export type DateParts = {
  day: number;
  month: number;
  year: number;
  hour: number;
  minute: number;
};

export function dateFromParts(parts: DateParts): Date {
  return new Date(
    parts.year,
    parts.month,
    parts.day,
    parts.hour,
    parts.minute,
    0,
    0,
  );
}

/** Parse one timestamp line; year optional when `defaultYear` is set. */
export function parseDateLineParts(
  s: string,
  defaultYear: number | null = null,
): DateParts {
  const cleaned = s.trim().replace(/\bSept\b/, "Sep");
  let m =
    /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),\s+(\d{1,2}):(\d{2})$/.exec(cleaned);
  if (m) {
    const month = MONTHS[m[2]!];
    if (month === undefined) throw new Error(`Bad month in date: ${s}`);
    return {
      day: Number(m[1]),
      month,
      year: Number(m[3]),
      hour: Number(m[4]),
      minute: Number(m[5]),
    };
  }
  m = /^(\d{1,2})\s+([A-Za-z]+),\s+(\d{1,2}):(\d{2})$/.exec(cleaned);
  if (m) {
    const month = MONTHS[m[2]!];
    if (month === undefined) throw new Error(`Bad month in date: ${s}`);
    if (defaultYear === null) {
      throw new Error(`Bad date (missing year): ${s}`);
    }
    return {
      day: Number(m[1]),
      month,
      year: defaultYear,
      hour: Number(m[3]),
      minute: Number(m[4]),
    };
  }
  throw new Error(`Bad date: ${s}`);
}

/**
 * Parse date lines with optional year rollover. Pass lines in oldest-first
 * order so yearless rows inherit the prior year and roll forward when month
 * goes backward (e.g. Dec 2025 → Jan → 2026).
 */
export function parseDateLinesOldestFirst(
  dateLines: string[],
  fallbackYear: number | null = null,
): Date[] {
  const dates: Date[] = [];
  let carryYear: number | null = null;
  let prevMonth: number | null = null;
  for (const line of dateLines) {
    const withYear = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),/.test(
      line.trim().replace(/\bSept\b/, "Sep"),
    );
    let year = carryYear;
    if (withYear) {
      const p = parseDateLineParts(line);
      year = p.year;
    } else if (year === null) {
      if (fallbackYear === null) {
        throw new Error(`Yearless date before any dated line: ${line}`);
      }
      year = fallbackYear;
    } else if (prevMonth !== null) {
      const monthTok = line.trim().replace(/\bSept\b/, "Sep").split(/\s+/)[1];
      const monthName = monthTok?.replace(/,$/, "") ?? "";
      const month = MONTHS[monthName];
      if (month !== undefined && month < prevMonth) {
        year += 1;
      }
    }
    const p = parseDateLineParts(line, year);
    dates.push(dateFromParts(p));
    carryYear = p.year;
    prevMonth = p.month;
  }
  return dates;
}

function tryParseDatesOldestFirst(
  linesOldestFirst: string[],
  fallbackYear: number | null = null,
): Date[] | null {
  try {
    const parsed = parseDateLinesOldestFirst(
      linesOldestFirst,
      fallbackYear,
    );
    const monotonic = parsed.every(
      (d, i) => i === 0 || parsed[i - 1]!.getTime() <= d.getTime(),
    );
    return monotonic ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Prefer newest-first in the file (common export); fall back to oldest-first.
 * Returned dates are always oldest-first. Fully yearless files use
 * `fallbackYear` (default: current calendar year).
 */
export function parseDatesFromLines(
  dateLines: string[],
  fallbackYear: number = new Date().getFullYear(),
): {
  dates: Date[];
  newestFirst: boolean;
  yearInferred: boolean;
} {
  const reversed = tryParseDatesOldestFirst([...dateLines].reverse());
  if (reversed) {
    return { dates: reversed, newestFirst: true, yearInferred: false };
  }
  const reverseInferred = tryParseDatesOldestFirst(
    [...dateLines].reverse(),
    fallbackYear,
  );
  if (reverseInferred) {
    return { dates: reverseInferred, newestFirst: true, yearInferred: true };
  }
  const forward = tryParseDatesOldestFirst([...dateLines]);
  if (forward) {
    return { dates: forward, newestFirst: false, yearInferred: false };
  }
  const forwardInferred = tryParseDatesOldestFirst(
    [...dateLines],
    fallbackYear,
  );
  if (!forwardInferred) {
    throw new Error(
      "Could not parse dates (ordering or yearless rows ambiguous).",
    );
  }
  return { dates: forwardInferred, newestFirst: false, yearInferred: true };
}

/** Scoring-line keys for one round, taken from the catalog (not hard-coded names). */
export function componentKeysForRound(
  components: string[],
  roundIndex: number,
): string[] {
  const groups = groupScoreComponents(components);
  const grouped = groups.filter((g) => g.heading);
  if (grouped.length > 0) {
    return grouped[roundIndex]?.fields.map((f) => f.key) ?? [];
  }
  const key = components[roundIndex];
  return key ? [key] : [];
}

/**
 * Map one parsed score line onto this game's component keys.
 * Split/pipe: first key = books, second = cards.
 * Lone number: last key gets the value, earlier keys 0 (books-empty / cards-only).
 */
export function mapRoundToScores(
  round: ParsedRound,
  roundIndex: number,
  components: string[],
): Record<string, number> {
  const keys = componentKeysForRound(components, roundIndex);
  if (keys.length === 0) return {};

  if (round.kind === "split" || round.kind === "pipe-only") {
    if (keys.length === 1) {
      return { [keys[0]!]: round.total };
    }
    return {
      [keys[0]!]: round.books,
      [keys[1]!]: round.cards,
    };
  }
  if (round.kind === "single") {
    const out: Record<string, number> = {};
    for (let i = 0; i < keys.length; i += 1) {
      out[keys[i]!] = i === keys.length - 1 ? round.raw : 0;
    }
    return out;
  }
  return Object.fromEntries(keys.map((k) => [k, 0]));
}

/** How many round slots this catalog uses (Hand & Foot: 4 headings; Jaipur: 4). */
export function catalogRoundCount(components: string[]): number {
  const groups = groupScoreComponents(components);
  const grouped = groups.filter((g) => g.heading);
  if (grouped.length > 0) return grouped.length;
  return components.length;
}

/**
 * Map plus-chain addends onto sequential catalog rounds. Extra addends
 * beyond the catalog are returned (not stored).
 */
export function scoresFromPlusChain(
  parts: number[],
  components: string[],
): { componentScores: Record<string, number>; extra: number[] } {
  const slots = catalogRoundCount(components);
  const used = parts.slice(0, slots);
  const extra = parts.slice(slots);
  const componentScores: Record<string, number> = {};
  for (let i = 0; i < slots; i += 1) {
    const val = used[i] ?? 0;
    Object.assign(
      componentScores,
      mapRoundToScores(
        {
          kind: "single",
          books: null,
          cards: null,
          total: val,
          raw: val,
        },
        i,
        components,
      ),
    );
  }
  return { componentScores, extra };
}

export function scoresFromPlayerRounds(
  rounds: ParsedRound[],
  components: string[],
): Record<string, number> {
  if (rounds.length === 1 && rounds[0]?.kind === "plus-chain") {
    return scoresFromPlusChain(rounds[0].parts, components).componentScores;
  }
  const componentScores: Record<string, number> = {};
  for (let i = 0; i < rounds.length; i += 1) {
    Object.assign(
      componentScores,
      mapRoundToScores(rounds[i]!, i, components),
    );
  }
  return componentScores;
}

export function makeImportKey(batch: string, gameNumber1Based: number): string {
  return `${batch}:${gameNumber1Based}`;
}

/**
 * Paper score-card row order (not the seed array order — wonders sits
 * above progress tokens on the card).
 */
export const DUEL_CARD_ROW_COMPONENTS = [
  "Blue cards",
  "Green cards",
  "Yellow cards",
  "Purple cards",
  "Wonders",
  "Progress tokens",
  "Coins (VP)",
  "Military",
] as const;

export function duelCardToComponentScores(
  values: number[],
): Record<string, number> {
  if (values.length !== DUEL_CARD_ROW_COMPONENTS.length) {
    throw new Error(
      `Expected ${DUEL_CARD_ROW_COMPONENTS.length} Duel rows, got ${values.length}`,
    );
  }
  const out: Record<string, number> = {};
  for (let i = 0; i < DUEL_CARD_ROW_COMPONENTS.length; i += 1) {
    out[DUEL_CARD_ROW_COMPONENTS[i]!] = values[i]!;
  }
  return out;
}

/** First game of a day at 19:00; later same-day games +30 minutes each. */
export function duelPlayedAt(
  isoDate: string,
  indexOnThatDay: number,
): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) throw new Error(`Bad card date: ${isoDate}`);
  const hour = 19;
  const minute = indexOnThatDay * 30;
  return new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    hour + Math.floor(minute / 60),
    minute % 60,
    0,
    0,
  ).getTime();
}

export function pairRoundCountsWithDates<T>(
  datesOldestFirst: T[],
  roundCounts: number[],
): {
  segments: Array<{ dates: T[]; incomplete: boolean }>;
  leftover: T[];
} {
  let cursor = 0;
  const segments = roundCounts.map((count) => {
    const dates = datesOldestFirst.slice(cursor, cursor + count);
    cursor += count;
    return { dates, incomplete: dates.length < count };
  });
  return { segments, leftover: datesOldestFirst.slice(cursor) };
}
