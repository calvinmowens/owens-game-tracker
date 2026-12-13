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
  return { kind: "unparsed", raw: s };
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

/** Parse "5 Dec 2025, 16:11" → Date (local wall time, no TZ conversion). */
function parseDateLine(s) {
  const cleaned = s.trim().replace(/\bSept\b/, "Sep");
  const m =
    /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),\s+(\d{1,2}):(\d{2})$/.exec(cleaned);
  if (!m) throw new Error(`Bad date: ${s}`);
  const month = MONTHS[m[2]];
  if (month === undefined) throw new Error(`Bad month in date: ${s}`);
  return new Date(
    Number(m[3]),
    month,
    Number(m[1]),
    Number(m[4]),
    Number(m[5]),
    0,
    0,
  );
}

function roundToComponents(round, roundIndex) {
  const n = roundIndex + 1;
  const booksKey = `Round ${n} Books & Bonus Points`;
  const cardsKey = `Round ${n} Card Points`;
  if (round.kind === "split" || round.kind === "pipe-only") {
    return {
      [booksKey]: round.books,
      [cardsKey]: round.cards,
      ambiguous: false,
      mapping: "split",
    };
  }
  if (round.kind === "single") {
    // Provisional: negatives → Card Points (books aren't negative);
    // non-negative → Books & Bonus (same as legacy Round N → Books).
    const v = round.raw;
    if (v < 0) {
      return {
        [booksKey]: 0,
        [cardsKey]: v,
        ambiguous: true,
        mapping: "single→cards (negative)",
      };
    }
    return {
      [booksKey]: v,
      [cardsKey]: 0,
      ambiguous: true,
      mapping: "single→books (provisional)",
    };
  }
  return {
    [booksKey]: 0,
    [cardsKey]: 0,
    ambiguous: true,
    mapping: `unparsed:${round.raw}`,
  };
}

function playerEntry(pdata) {
  const componentScores = {};
  const flags = [];
  for (let i = 0; i < pdata.rounds.length; i++) {
    const mapped = roundToComponents(pdata.rounds[i], i);
    for (const [k, v] of Object.entries(mapped)) {
      if (k === "ambiguous" || k === "mapping") continue;
      componentScores[k] = v;
    }
    if (mapped.ambiguous) {
      flags.push({
        round: i + 1,
        raw: pdata.rounds[i],
        mapping: mapped.mapping,
      });
    }
  }
  const computed = Object.values(componentScores).reduce((a, b) => a + b, 0);
  return {
    componentScores,
    computedTotal: computed,
    fileFinal: pdata.final,
    ambiguousRounds: flags,
    roundCount: pdata.rounds.length,
  };
}

// ---- main ----
const lines = rtfToLines(fs.readFileSync(scoresPath, "utf8"));
const games = parseGames(lines);
const dateLines = fs
  .readFileSync(datesPath, "utf8")
  .trim()
  .split(/\r?\n/)
  .filter(Boolean);
const dates = dateLines.map(parseDateLine);

const datesNewestFirst = dates.every(
  (d, i) => i === 0 || dates[i - 1].getTime() >= d.getTime(),
);
const datesOldestFirst = dates.every(
  (d, i) => i === 0 || dates[i - 1].getTime() <= d.getTime(),
);

// Scores: oldest at TOP (user-confirmed). Dates file observed newest-first.
// Pairing hypothesis: reverse dates → oldest-first, take first N = game count
// (the N oldest dates). Flagged when counts differ.
const datesOldest = datesNewestFirst ? [...dates].reverse() : [...dates];
const dateLinesOldest = datesNewestFirst
  ? [...dateLines].reverse()
  : [...dateLines];

const countMismatch = games.length !== dates.length;
const flags = [];
if (countMismatch) {
  flags.push(
    `COUNT MISMATCH: ${games.length} scored games vs ${dates.length} dates. Provisional pairing uses the ${games.length} oldest dates only (after reversing the dates file to oldest-first). Confirm before import.`,
  );
}
if (!datesNewestFirst && !datesOldestFirst) {
  flags.push("Dates file is not monotonic — ordering is ambiguous.");
} else if (datesNewestFirst) {
  flags.push(
    "Dates file is newest-first (top = most recent). Scores file is oldest-first (top = oldest). Pairing reverses the dates list.",
  );
}

const rows = games.map((g, idx) => {
  const jenna = playerEntry(g.players.Jenna ?? { rounds: [], final: null });
  const calvin = playerEntry(g.players.Calvin ?? { rounds: [], final: null });
  const dateLine = dateLinesOldest[idx] ?? null;
  const dateObj = datesOldest[idx] ?? null;
  const playedAt = dateObj ? dateObj.getTime() : null;
  const importKey = `${importBatch}:${idx + 1}`;

  if (jenna.roundCount !== 4) {
    flags.push(`Game ${idx + 1} Jenna has ${jenna.roundCount} rounds (expected 4).`);
  }
  if (calvin.roundCount !== 4) {
    flags.push(`Game ${idx + 1} Calvin has ${calvin.roundCount} rounds (expected 4).`);
  }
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

  return {
    gameNumber: idx + 1,
    importKey,
    note: g.note,
    dateLine,
    playedAt,
    dateProvisional: countMismatch,
    jenna,
    calvin,
  };
});

const payload = {
  gameName,
  importBatch,
  players: ["Calvin", "Jenna"],
  status: "completed",
  componentMapping: {
    splitLine: "`books + cards | total` → Round N Books & Bonus Points = books, Round N Card Points = cards (pipe total ignored).",
    singleLine:
      "Ambiguous round total with no split. Provisional: value ≥ 0 → Books & Bonus (Card Points 0); value < 0 → Card Points (Books 0). Needs user confirmation.",
  },
  ordering: {
    scoresFile: "oldest-first (user-confirmed)",
    datesFile: datesNewestFirst
      ? "newest-first (observed)"
      : datesOldestFirst
        ? "oldest-first (observed)"
        : "non-monotonic",
    pairing:
      "Reverse dates to oldest-first, then pair by index with scores. When counts differ, only the oldest N dates are used (PROVISIONAL).",
  },
  flags,
  scoresCount: games.length,
  datesCount: dates.length,
  games: rows.map((r) => ({
    importKey: r.importKey,
    playedAt: r.playedAt,
    dateLine: r.dateLine,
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
  if (r.kind === "split") return `${r.books}+${r.cards}`;
  if (r.kind === "pipe-only") return `0+${r.cards}`;
  if (r.kind === "single") return `${r.raw}※`;
  return String(r.raw);
}

const md = [];
md.push("# Hand & Foot historical import verification");
md.push("");
md.push("## Ordering");
md.push("");
md.push(`- **Scores file** (\`handandfoot1_scores.rtf\`): **oldest at top** (user-confirmed).`);
md.push(
  `- **Dates file** (\`dates_filtered.txt\`): **${datesNewestFirst ? "newest at top" : datesOldestFirst ? "oldest at top" : "not monotonic"}** (observed: first \`${dateLines[0]}\`, last \`${dateLines[dateLines.length - 1]}\`).`,
);
md.push(
  `- **Pairing**: reverse dates → oldest-first, then index-align with scores.`,
);
md.push("");
md.push("## Counts & flags");
md.push("");
md.push(`- Scored games: **${games.length}**`);
md.push(`- Dates: **${dates.length}**`);
if (countMismatch) {
  md.push(
    `- **COUNT MISMATCH** — provisional table uses the **${games.length} oldest** dates only. Do not import until you confirm which dates belong to this scores file.`,
  );
}
md.push("");
for (const f of flags) md.push(`- ⚠ ${f}`);
md.push("");
md.push("## Component mapping");
md.push("");
md.push(
  "- Typical line `900 + 500 | 1,400` → **Books & Bonus Points = 900**, **Card Points = 500** (pipe total ignored; app recalculates).",
);
md.push(
  "- Single number (※) with no `+`: **ambiguous**. Provisional: ≥0 → Books & Bonus (Cards 0); <0 → Card Points (Books 0). **Needs your decision before import.**",
);
md.push("- Line 5 / final total per player is ignored.");
md.push("");
md.push("## Verification table");
md.push("");
md.push(
  "| # | Date (provisional) | Jenna R1–R4 (books+cards) | Jenna Σ / file | Calvin R1–R4 | Calvin Σ / file | Notes |",
);
md.push(
  "|---:|---|---|---|---|---|---|",
);

for (const r of rows) {
  const j = r.jenna;
  const c = r.calvin;
  const jRounds = [0, 1, 2, 3]
    .map((i) => fmtRound(games[r.gameNumber - 1].players.Jenna, i))
    .join(" · ");
  const cRounds = [0, 1, 2, 3]
    .map((i) => fmtRound(games[r.gameNumber - 1].players.Calvin, i))
    .join(" · ");
  const jTot = `${j.computedTotal}${j.fileFinal != null && j.fileFinal !== j.computedTotal ? ` ≠ ${j.fileFinal}` : j.fileFinal != null ? ` = ${j.fileFinal}` : ""}`;
  const cTot = `${c.computedTotal}${c.fileFinal != null && c.fileFinal !== c.computedTotal ? ` ≠ ${c.fileFinal}` : c.fileFinal != null ? ` = ${c.fileFinal}` : ""}`;
  const noteBits = [];
  if (r.note) noteBits.push(r.note);
  if (j.ambiguousRounds.length || c.ambiguousRounds.length) {
    noteBits.push("has ※ singles");
  }
  if (r.dateProvisional) noteBits.push("date provisional");
  md.push(
    `| ${r.gameNumber} | ${r.dateLine ?? "MISSING"} | ${jRounds} | ${jTot} | ${cRounds} | ${cTot} | ${noteBits.join("; ") || ""} |`,
  );
}

md.push("");
md.push("## Ambiguous single-number rounds (※)");
md.push("");
md.push("| Game # | Player | Round | Raw | Provisional mapping |");
md.push("|---:|---|---:|---:|---|");
for (const r of rows) {
  for (const who of ["jenna", "calvin"]) {
    const label = who === "jenna" ? "Jenna" : "Calvin";
    for (const a of r[who].ambiguousRounds) {
      md.push(
        `| ${r.gameNumber} | ${label} | ${a.round} | ${a.raw.raw ?? a.raw.total} | ${a.mapping} |`,
      );
    }
  }
}

md.push("");
md.push("## Decisions needed before import");
md.push("");
md.push("1. **Date pairing**: confirm whether the 83 oldest dates (after reversing the dates file) are correct, or provide the right 83 dates / a corrected dates file.");
md.push("2. **Single-number rounds (※)**: confirm Books vs Card Points mapping (or provide splits).");
md.push("");
md.push(`Generated JSON: \`${outJson}\` (dates marked provisional when counts mismatch).`);
md.push("");

fs.mkdirSync(path.dirname(outVerify), { recursive: true });
fs.writeFileSync(outVerify, md.join("\n"));
console.log(
  JSON.stringify(
    {
      games: games.length,
      dates: dates.length,
      outJson,
      outVerify,
      flagCount: flags.length,
    },
    null,
    2,
  ),
);
