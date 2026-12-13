#!/usr/bin/env node
/**
 * Generic parser for Calvin/Jenna score RTF dumps + a dates list.
 *
 * Hand & Foot layout (handandfoot1_scores.rtf):
 *   JENNA
 *   <round lines…>   # "books + cards | total" or a single number
 *   <final total>     # ignored (app recalculates)
 *   CALVIN
 *   …
 *   ________
 *
 * Usage:
 *   node scripts/historical/parse-scores-rtf.mjs \
 *     --scores /path/to/handandfoot1_scores.rtf \
 *     --dates /path/to/dates_filtered.txt \
 *     --game "Hand & Foot" \
 *     --out-json scripts/historical/hand-and-foot.json \
 *     --out-verify /cursor/stores/self/docs/handandfoot-import-verification.md
 */
import fs from "node:fs";
import path from "node:path";

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return fallback;
}

const scoresPath = arg(
  "--scores",
  "/cursor/stores/self/uploads/handandfoot1_scores.rtf",
);
const datesPath = arg(
  "--dates",
  "/cursor/stores/self/uploads/dates_filtered.txt",
);
const gameName = arg("--game", "Hand & Foot");
const outJson = arg("--out-json", "scripts/historical/hand-and-foot.json");
const outVerify = arg(
  "--out-verify",
  "/cursor/stores/self/docs/handandfoot-import-verification.md",
);
const importBatch = arg("--batch", "hand-and-foot-1");
const layoutArg = arg("--layout", "auto");
const maxRoundsArg = arg("--max-rounds", "");
const maxRounds = maxRoundsArg ? Number(maxRoundsArg) : null;
const fallbackYear = Number(arg("--year", String(new Date().getFullYear())));

function parseNum(tok) {
  return Number.parseInt(String(tok).replace(/,/g, "").replace(/\s/g, ""), 10);
}

function parseRound(line) {
  const s = line.trim();
  let m = /^(-?[\d,]+)\s*\+\s*(-?[\d,]+)\s*(?:\|\s*(-?[\d,]+))?\s*$/.exec(s);
  if (m) {
    const books = parseNum(m[1]);
    const cards = parseNum(m[2]);
    const total = m[3] ? parseNum(m[3]) : books + cards;
    return { kind: "split", books, cards, total };
  }
  m = /^(-?[\d,]+)\s*\|\s*(-?[\d,]+)\s*$/.exec(s);
  if (m) {
    const cards = parseNum(m[1]);
    const total = parseNum(m[2]);
    return { kind: "pipe-only", books: 0, cards, total };
  }
  m = /^(-?[\d,]+)\s*$/.exec(s);
  if (m) {
    const raw = parseNum(m[1]);
    return { kind: "single", books: null, cards: null, total: raw, raw };
  }
  const plus = parsePlusChain(s);
  if (plus) return plus;
  return { kind: "unparsed", raw: s };
}

/** `61 + 89 + 59 + 76 = 285` or incomplete `61 + 82 +`. */
function parsePlusChain(s) {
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
    fileFinal: Number.isNaN(fileFinal) ? null : fileFinal,
    raw: cleaned,
  };
}

function rtfToLines(raw) {
  const text = raw.replace(/\\'([0-9a-fA-F]{2})/g, (_, h) =>
    String.fromCharCode(Number.parseInt(h, 16)),
  );
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    let s = line.replace(/\\[a-zA-Z]+\-?\d* ?/g, "");
    s = s.replace(/[{}]/g, "").replace(/\u00a0/g, " ").trim();
    s = s.replace(/\s+/g, " ");
    if (s && s !== "\\") out.push(s);
  }
  const start = out.findIndex((l) => l.toUpperCase().startsWith("JENNA"));
  return start >= 0 ? out.slice(start) : out;
}

function parseGames(lines) {
  const games = [];
  let i = 0;
  let curNote = null;
  while (i < lines.length) {
    const l = lines[i];
    if (/^_+$/.test(l) || l.startsWith("___")) {
      i += 1;
      continue;
    }
    const up = l.toUpperCase().trim();
    if (up.startsWith("JENNA") || up.startsWith("CALVIN")) {
      const game = { note: curNote, players: {} };
      curNote = null;
      while (
        i < lines.length &&
        !/^_+$/.test(lines[i]) &&
        !lines[i].startsWith("___")
      ) {
        const name = lines[i].toUpperCase().trim();
        if (name.startsWith("JENNA") || name.startsWith("CALVIN")) {
          const who = name.startsWith("JENNA") ? "Jenna" : "Calvin";
          i += 1;
          const rounds = [];
          while (
            i < lines.length &&
            !/^_+$/.test(lines[i]) &&
            !lines[i].startsWith("___") &&
            !lines[i].toUpperCase().startsWith("JENNA") &&
            !lines[i].toUpperCase().startsWith("CALVIN")
          ) {
            if (/\d/.test(lines[i]) || lines[i].trim().startsWith("-")) {
              rounds.push(parseRound(lines[i]));
              i += 1;
            } else break;
          }
          let body = rounds;
          let final = null;
          if (rounds.length >= 2 && rounds[rounds.length - 1].kind === "single") {
            body = rounds.slice(0, -1);
            final = rounds[rounds.length - 1].raw;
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

const MONTHS = {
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

function dateFromParts(day, month, year, hour, minute) {
  return new Date(year, month, day, hour, minute, 0, 0);
}

/** Parse one timestamp line; year optional when `defaultYear` is set. */
function parseDateLineParts(s, defaultYear = null) {
  const cleaned = s.trim().replace(/\bSept\b/, "Sep");
  let m =
    /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),\s+(\d{1,2}):(\d{2})$/.exec(cleaned);
  if (m) {
    const month = MONTHS[m[2]];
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
    const month = MONTHS[m[2]];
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
 * Parse date lines with optional year rollover. Pass lines in **oldest-first**
 * order so yearless rows inherit the prior year and roll forward when month
 * goes backward (e.g. Dec 2025 → Jan → 2026).
 */
function parseDateLinesOldestFirst(dateLines, yearFallback = null) {
  const dates = [];
  let carryYear = null;
  let prevMonth = null;
  for (const line of dateLines) {
    const withYear = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),/.test(
      line.trim().replace(/\bSept\b/, "Sep"),
    );
    let year = carryYear;
    if (withYear) {
      const p = parseDateLineParts(line);
      year = p.year;
    } else if (year === null) {
      if (yearFallback === null) {
        throw new Error(`Yearless date before any dated line: ${line}`);
      }
      year = yearFallback;
    } else if (prevMonth !== null) {
      const monthTok = line.trim().replace(/\bSept\b/, "Sep").split(/\s+/)[1];
      const monthName = monthTok?.replace(/,$/, "") ?? "";
      const month = MONTHS[monthName];
      if (month !== undefined && month < prevMonth) {
        year += 1;
      }
    }
    const p = parseDateLineParts(line, year);
    dates.push(dateFromParts(p.day, p.month, p.year, p.hour, p.minute));
    carryYear = p.year;
    prevMonth = p.month;
  }
  return dates;
}

function roundToComponents(round, roundIndex, layout) {
  if (layout === "fruit-boss" || layout === "plus-chain" || round.kind === "plus-chain") {
    const rawParts =
      round.kind === "plus-chain" ? round.parts : [round.raw ?? round.total];
    const cap = maxRounds && maxRounds > 0 ? maxRounds : rawParts.length;
    const extra = rawParts.slice(cap);
    const componentScores = {};
    for (let i = 0; i < cap; i++) {
      componentScores[`Round ${i + 1}`] = rawParts[i] ?? 0;
    }
    return {
      ...componentScores,
      single: false,
      mapping: "plus-chain→Round N",
      plusChain: true,
      fileFinal: round.fileFinal ?? null,
      partCount: cap,
      scoredRounds: Math.min(rawParts.length, cap),
      extra,
    };
  }
  const n = roundIndex + 1;
  const booksKey = `Round ${n} Books & bonus points`;
  const cardsKey = `Round ${n} Card points`;
  if (round.kind === "split" || round.kind === "pipe-only") {
    return {
      [booksKey]: round.books,
      [cardsKey]: round.cards,
      single: false,
      mapping: "split",
    };
  }
  if (round.kind === "single") {
    const v = round.raw;
    return {
      [booksKey]: 0,
      [cardsKey]: v,
      single: true,
      mapping: "single→card points (books 0)",
    };
  }
  return {
    [booksKey]: 0,
    [cardsKey]: 0,
    single: false,
    mapping: `unparsed:${round.raw}`,
    unparsed: true,
  };
}

const META_KEYS = new Set([
  "single",
  "mapping",
  "unparsed",
  "plusChain",
  "fileFinal",
  "partCount",
  "scoredRounds",
  "extra",
]);

function playerEntry(pdata, layout) {
  const componentScores = {};
  const singles = [];
  const unparsed = [];
  const extras = [];
  let roundCount = 0;
  let scoredRounds = 0;
  let plusFinal = pdata.final;
  for (let i = 0; i < pdata.rounds.length; i++) {
    const mapped = roundToComponents(pdata.rounds[i], i, layout);
    for (const [k, v] of Object.entries(mapped)) {
      if (META_KEYS.has(k)) continue;
      componentScores[k] = v;
    }
    if (mapped.plusChain) {
      roundCount += mapped.partCount ?? 0;
      scoredRounds += mapped.scoredRounds ?? mapped.partCount ?? 0;
      if (mapped.fileFinal != null) plusFinal = mapped.fileFinal;
      if (mapped.extra?.length) {
        extras.push({ round: i + 1, extra: mapped.extra });
      }
    } else {
      roundCount += 1;
      scoredRounds += 1;
    }
    if (mapped.single) {
      singles.push({
        round: i + 1,
        raw: pdata.rounds[i].raw,
        mapping: mapped.mapping,
      });
    }
    if (mapped.unparsed) {
      unparsed.push({ round: i + 1, raw: pdata.rounds[i].raw });
    }
  }
  const computed = Object.values(componentScores).reduce((a, b) => a + b, 0);
  return {
    componentScores,
    computedTotal: computed,
    fileFinal: plusFinal,
    singleRounds: singles,
    unparsedRounds: unparsed,
    extraAddends: extras,
    roundCount,
    scoredRounds,
  };
}

// ---- main ----
const lines = rtfToLines(fs.readFileSync(scoresPath, "utf8"));
const games = parseGames(lines);
const hasPlusChain = games.some((g) =>
  ["Jenna", "Calvin"].some((who) =>
    (g.players[who]?.rounds ?? []).some((r) => r.kind === "plus-chain"),
  ),
);
const layout =
  layoutArg === "auto"
    ? hasPlusChain
      ? "plus-chain"
      : "hand-and-foot"
    : layoutArg;
const dateLines = fs
  .readFileSync(datesPath, "utf8")
  .trim()
  .split(/\r?\n/)
  .filter(Boolean);
function tryParseDatesOldestFirst(linesOldestFirst, yearFallback = null) {
  try {
    const parsed = parseDateLinesOldestFirst(linesOldestFirst, yearFallback);
    const monotonic = parsed.every(
      (d, i) => i === 0 || parsed[i - 1].getTime() <= d.getTime(),
    );
    return monotonic ? parsed : null;
  } catch {
    return null;
  }
}

// Prefer newest-first in file (common export); fall back to oldest-first.
let datesNewestFirst = false;
let yearInferred = false;
let dates = tryParseDatesOldestFirst([...dateLines].reverse());
if (dates) {
  datesNewestFirst = true;
} else {
  dates = tryParseDatesOldestFirst([...dateLines].reverse(), fallbackYear);
  if (dates) {
    datesNewestFirst = true;
    yearInferred = true;
  } else {
    dates = tryParseDatesOldestFirst([...dateLines]);
    if (!dates) {
      dates = tryParseDatesOldestFirst([...dateLines], fallbackYear);
      yearInferred = Boolean(dates);
    }
    if (!dates) {
      throw new Error(
        "Could not parse dates (ordering or yearless rows ambiguous).",
      );
    }
  }
}

const datesOldest = [...dates];
const dateLinesOldest = datesNewestFirst
  ? [...dateLines].reverse()
  : [...dateLines];

const flags = [];
if (datesNewestFirst) {
  flags.push(
    "Dates file is newest-first (top = most recent). Scores file is oldest-first (top = oldest). Pairing reverses the dates list, then segments by round count.",
  );
}
if (yearInferred) {
  flags.push(
    `Dates file has no years; inferred calendar year ${fallbackYear} (oldest-first rollover still applies).`,
  );
}
if (maxRounds) {
  flags.push(
    `Capping plus-chain games at ${maxRounds} rounds (extra addends flagged, not stored). Date segments use ${maxRounds} timestamps per game.`,
  );
}

let dateCursor = 0;
const rows = [];

for (let idx = 0; idx < games.length; idx++) {
  const g = games[idx];
  const jenna = playerEntry(
    g.players.Jenna ?? { rounds: [], final: null },
    layout,
  );
  const calvin = playerEntry(
    g.players.Calvin ?? { rounds: [], final: null },
    layout,
  );
  const roundCount = Math.max(jenna.roundCount, calvin.roundCount);
  const importKey = `${importBatch}:${idx + 1}`;

  if (jenna.roundCount !== calvin.roundCount) {
    flags.push(
      `Game ${idx + 1} Jenna has ${jenna.roundCount} rounds, Calvin has ${calvin.roundCount}; using ${roundCount} dates.`,
    );
  }
  if (
    (layout === "fruit-boss" || layout === "plus-chain") &&
    maxRounds &&
    (jenna.scoredRounds < maxRounds || calvin.scoredRounds < maxRounds)
  ) {
    flags.push(
      `Game ${idx + 1} is incomplete (Jenna ${jenna.scoredRounds} rounds, Calvin ${calvin.scoredRounds}; missing later rounds stored as 0).`,
    );
  }
  for (const who of [jenna, calvin]) {
    for (const ex of who.extraAddends ?? []) {
      flags.push(
        `Game ${idx + 1} extra addend(s) beyond Round ${who.roundCount}: ${ex.extra.join(", ")}.`,
      );
    }
  }

  const segmentLines = dateLinesOldest.slice(dateCursor, dateCursor + roundCount);
  const segmentDates = datesOldest.slice(dateCursor, dateCursor + roundCount);
  const incomplete = segmentDates.length < roundCount;
  if (incomplete) {
    flags.push(
      `Game ${idx + 1} needs ${roundCount} dates but only ${segmentDates.length} remain at index ${dateCursor}.`,
    );
  }
  dateCursor += roundCount;

  const start = segmentLines[0] ?? null;
  const end = segmentLines[segmentLines.length - 1] ?? null;
  const startObj = segmentDates[0] ?? null;
  const endObj = segmentDates[segmentDates.length - 1] ?? null;
  const spansDays =
    startObj &&
    endObj &&
    startObj.toDateString() !== endObj.toDateString();

  if (
    jenna.fileFinal != null &&
    jenna.computedTotal !== jenna.fileFinal
  ) {
    flags.push(
      `Game ${idx + 1} Jenna total mismatch: computed ${jenna.computedTotal} vs file ${jenna.fileFinal}.`,
    );
  }
  if (
    calvin.fileFinal != null &&
    calvin.computedTotal !== calvin.fileFinal
  ) {
    flags.push(
      `Game ${idx + 1} Calvin total mismatch: computed ${calvin.computedTotal} vs file ${calvin.fileFinal}.`,
    );
  }
  for (const u of [...jenna.unparsedRounds, ...calvin.unparsedRounds]) {
    flags.push(`Game ${idx + 1} unparsed round ${u.round}: ${u.raw}`);
  }

  rows.push({
    gameNumber: idx + 1,
    importKey,
    note: g.note,
    roundCount,
    dateIndex: dateCursor - roundCount,
    dateStart: start,
    dateEnd: end,
    roundDates: segmentLines,
    playedAt: startObj ? startObj.getTime() : null,
    dateProvisional: incomplete,
    spansDays,
    jenna,
    calvin,
  });
}

const leftoverLines = dateLinesOldest.slice(dateCursor);
const leftoverCount = leftoverLines.length;
const expectedDates = rows.reduce((n, r) => n + r.roundCount, 0);
const pairingReconciles =
  dates.length === expectedDates && leftoverCount === 0 &&
  rows.every((r) => !r.dateProvisional);

if (dates.length !== expectedDates) {
  flags.push(
    `DATE/ROUND DRIFT: ${dates.length} dates vs ${expectedDates} scored rounds (${games.length} games). Difference ${dates.length - expectedDates}.`,
  );
}
if (leftoverCount > 0) {
  flags.push(
    `${leftoverCount} leftover dates after assigning every game's rounds (oldest-first cursor at ${dateCursor}). Unassigned (newest) timestamps listed below.`,
  );
}

const payload = {
  gameName,
  importBatch,
  players: ["Calvin", "Jenna"],
  status: "completed",
  pairingReconciles,
  expectedRoundDates: expectedDates,
  leftoverDateCount: leftoverCount,
  leftoverDates: leftoverLines,
  layout,
  componentMapping:
    layout === "fruit-boss" || layout === "plus-chain"
      ? {
          plusChain: maxRounds
            ? `\`r1 + r2 + … = total\` → Round 1–${maxRounds}; extra addends flagged; the \`=\` total is ignored.`
            : "`r1 + r2 + r3 + r4 = total` → Round 1–4; the `=` total is ignored.",
        }
      : {
          splitLine:
            "`books + cards | total` → Round N Books & bonus points = books, Round N Card points = cards (pipe total ignored).",
          singleLine:
            "A lone number is Card points with Books & bonus points = 0 (including negatives).",
        },
  ordering: {
    scoresFile: "oldest-first (user-confirmed)",
    datesFile: datesNewestFirst
      ? "newest-first (observed)"
      : datesOldestFirst
        ? "oldest-first (observed)"
        : "non-monotonic",
    pairing:
      "Reverse dates to oldest-first. Each game consumes its actual round count as a contiguous date segment. Game playedAt = first date of the segment.",
  },
  flags,
  scoresCount: games.length,
  datesCount: dates.length,
  games: rows.map((r) => ({
    importKey: r.importKey,
    playedAt: r.playedAt,
    dateStart: r.dateStart,
    dateEnd: r.dateEnd,
    roundDates: r.roundDates,
    dateProvisional: r.dateProvisional,
    notes: r.note ?? undefined,
    entries: [
      {
        playerName: "Jenna",
        componentScores: r.jenna.componentScores,
      },
      {
        playerName: "Calvin",
        componentScores: r.calvin.componentScores,
      },
    ],
  })),
};

fs.mkdirSync(path.dirname(outJson), { recursive: true });
fs.writeFileSync(outJson, JSON.stringify(payload, null, 2) + "\n");

function fmtRound(pdata, i) {
  const r = pdata.rounds[i];
  if (!r) return "—";
  if (r.kind === "plus-chain") {
    return (r.parts ?? []).join(" · ");
  }
  if (r.kind === "split") return `${r.books}+${r.cards}`;
  if (r.kind === "pipe-only") return `0+${r.cards}`;
  if (r.kind === "single") return `${r.raw}※`;
  return String(r.raw);
}

function fmtFruitRounds(pdata) {
  const chain = (pdata.rounds ?? []).find((r) => r.kind === "plus-chain");
  if (chain) {
    const parts = [...chain.parts];
    while (parts.length < 4) parts.push(null);
    return parts
      .slice(0, 4)
      .map((n) => (n == null ? "—" : String(n)))
      .join(" · ");
  }
  return [0, 1, 2, 3].map((i) => fmtRound(pdata, i)).join(" · ");
}

const md = [];
md.push(`# ${gameName} historical import verification`);
md.push("");
md.push("## Ordering");
md.push("");
md.push(
  `- **Scores file** (\`${path.basename(scoresPath)}\`): **oldest at top** (user-confirmed).`,
);
md.push(
  `- **Dates file** (\`${path.basename(datesPath)}\`): **${datesNewestFirst ? "newest at top" : "oldest at top"}** (observed: first \`${dateLines[0]}\`, last \`${dateLines[dateLines.length - 1]}\`). One timestamp **per round**, not per game.`,
);
md.push(
  `- **Pairing**: reverse dates → oldest-first. Game *n* consumes its actual round count as a contiguous segment. \`playedAt\` = first date of that segment.`,
);
md.push(`- **Layout**: \`${layout}\`.`);
md.push("");
md.push("## Counts & flags");
md.push("");
md.push(`- Scored games: **${games.length}**`);
md.push(`- Dates: **${dates.length}**`);
md.push(`- Scored rounds (segment sizes): **${expectedDates}**`);
md.push(
  `- Pairing reconciles: **${pairingReconciles ? "yes" : "no"}**`,
);
if (!pairingReconciles) {
  md.push(
    `- **DRIFT** of **${dates.length - expectedDates}** (dates − rounds). Games are dated from the oldest timestamps by round count; leftover timestamps are unassigned.`,
  );
}
md.push("");
for (const f of flags) md.push(`- ⚠ ${f}`);
md.push("");
md.push("## Component mapping");
md.push("");
if (layout === "fruit-boss" || layout === "plus-chain") {
  md.push(
    maxRounds
      ? `- Plus-chain line → **Round 1–${maxRounds}**. Extra addends are flagged and not stored. The \`=\` total is ignored.`
      : "- Typical line `61 + 89 + 59 + 76 = 285` → **Round 1–4** = the four addends. The `=` total is ignored; app sums the rounds.",
  );
  md.push(
    "- Incomplete trailing `+` (missing later rounds) is kept and flagged; missing catalog rounds are stored as **0**.",
  );
} else {
  md.push(
    "- Typical line `900 + 500 | 1,400` → **Books & bonus points = 900**, **Card points = 500** (pipe total ignored; app recalculates).",
  );
  md.push(
    "- Single number (※) with no `+`: **Books & bonus points = 0**, **Card points = that number** (including negatives). Confirmed by user.",
  );
  md.push("- Line 5 / final total per player is ignored.");
}
md.push("");
md.push("## Game → date segments");
md.push("");
md.push(
  "| # | Rounds | Date index | Start | End | Spans days | Notes |",
);
md.push("|---:|---:|---:|---|---|---|---|");
for (const r of rows) {
  const noteBits = [];
  if (r.note) noteBits.push(r.note);
  if (r.dateProvisional) noteBits.push("INCOMPLETE SEGMENT");
  md.push(
    `| ${r.gameNumber} | ${r.roundCount} | ${r.dateIndex} | ${r.dateStart ?? "MISSING"} | ${r.dateEnd ?? "MISSING"} | ${r.spansDays ? "yes" : ""} | ${noteBits.join("; ") || ""} |`,
  );
}

if (leftoverCount > 0) {
  md.push("");
  md.push(`## Leftover dates (${leftoverCount}, unassigned)`);
  md.push("");
  for (const line of leftoverLines) md.push(`- ${line}`);
}

md.push("");
md.push("## Scores table");
md.push("");
md.push(
  layout === "fruit-boss" || layout === "plus-chain"
    ? "| # | playedAt (segment start) | Jenna rounds | Jenna Σ / file | Calvin rounds | Calvin Σ / file | Notes |"
    : "| # | playedAt (segment start) | Jenna R1–R4 (books+cards) | Jenna Σ / file | Calvin R1–R4 | Calvin Σ / file | Notes |",
);
md.push("|---:|---|---|---|---|---|---|");

for (const r of rows) {
  const j = r.jenna;
  const c = r.calvin;
  const g = games[r.gameNumber - 1];
  const jRounds = fmtFruitRounds(g.players.Jenna ?? { rounds: [] });
  const cRounds = fmtFruitRounds(g.players.Calvin ?? { rounds: [] });
  const jTot = `${j.computedTotal}${j.fileFinal != null && j.fileFinal !== j.computedTotal ? ` ≠ ${j.fileFinal}` : j.fileFinal != null ? ` = ${j.fileFinal}` : ""}`;
  const cTot = `${c.computedTotal}${c.fileFinal != null && c.fileFinal !== c.computedTotal ? ` ≠ ${c.fileFinal}` : c.fileFinal != null ? ` = ${c.fileFinal}` : ""}`;
  const noteBits = [];
  if (r.note) noteBits.push(r.note);
  if (j.singleRounds.length || c.singleRounds.length) {
    noteBits.push("has ※ singles");
  }
  if (r.spansDays) noteBits.push("spans days");
  if (r.dateProvisional) noteBits.push("incomplete dates");
  if (
    (layout === "fruit-boss" || layout === "plus-chain") &&
    ((maxRounds &&
      (j.scoredRounds < maxRounds || c.scoredRounds < maxRounds)) ||
      (j.extraAddends?.length ?? 0) > 0 ||
      (c.extraAddends?.length ?? 0) > 0)
  ) {
    noteBits.push(
      (j.extraAddends?.length || c.extraAddends?.length)
        ? "extra addend(s)"
        : "incomplete rounds (padded 0)",
    );
  }
  md.push(
    `| ${r.gameNumber} | ${r.dateStart ?? "MISSING"} | ${jRounds} | ${jTot} | ${cRounds} | ${cTot} | ${noteBits.join("; ") || ""} |`,
  );
}

md.push("");
md.push(
  layout === "fruit-boss" || layout === "plus-chain"
    ? "## Incomplete / odd rounds"
    : "## Single-number rounds (※) — Card points only",
);
md.push("");
md.push("| Game # | Player | Round | Raw | Mapping |");
md.push("|---:|---|---:|---:|---|");
for (const r of rows) {
  if (layout === "fruit-boss" || layout === "plus-chain") {
    const expectN = maxRounds || 4;
    if (
      r.jenna.scoredRounds < expectN ||
      r.calvin.scoredRounds < expectN
    ) {
      md.push(
        `| ${r.gameNumber} | both | ${r.jenna.scoredRounds}/${r.calvin.scoredRounds} | plus-chain | expected ${expectN}; missing rounds stored as 0 |`,
      );
    }
    for (const who of ["jenna", "calvin"]) {
      const label = who === "jenna" ? "Jenna" : "Calvin";
      for (const a of r[who].extraAddends ?? []) {
        md.push(
          `| ${r.gameNumber} | ${label} | extra | ${a.extra.join(", ")} | not stored (cap ${expectN}) |`,
        );
      }
    }
    continue;
  }
  for (const who of ["jenna", "calvin"]) {
    const label = who === "jenna" ? "Jenna" : "Calvin";
    for (const a of r[who].singleRounds) {
      md.push(
        `| ${r.gameNumber} | ${label} | ${a.round} | ${a.raw} | Books 0, Card points ${a.raw} |`,
      );
    }
  }
}

md.push("");
md.push("## Import readiness");
md.push("");
if (pairingReconciles) {
  md.push(
    "Date/round counts match. Single-number mapping is confirmed. Ready for `--prod` import after an explicit go-ahead.",
  );
} else {
  md.push(
    `Not a clean reconcile: **${dates.length} dates vs ${expectedDates} rounds**. All ${games.length} games are dated from the oldest ${expectedDates} timestamps; **${leftoverCount} newest dates are leftover**. Confirm whether those leftover timestamps are extra games not in this RTF (safe to ignore) or extra round stamps that should be absorbed into some games before import.`,
  );
}
md.push("");
md.push(`Generated JSON: \`${outJson}\`.`);
md.push("");

fs.mkdirSync(path.dirname(outVerify), { recursive: true });
fs.writeFileSync(outVerify, md.join("\n"));
console.log(
  JSON.stringify(
    {
      games: games.length,
      dates: dates.length,
      expectedDates,
      leftoverCount,
      pairingReconciles,
      outJson,
      outVerify,
      flagCount: flags.length,
    },
    null,
    2,
  ),
);
