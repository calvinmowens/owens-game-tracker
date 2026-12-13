#!/usr/bin/env node
/**
 * Build scripts/historical/7-wonders-duel.json from a transcribed
 * paper-card dump (no dates file — each card has a date).
 */
import fs from "node:fs";
import path from "node:path";

const srcPath = process.argv[2];
const outJson = process.argv[3] ?? "scripts/historical/7-wonders-duel.json";
const outVerify =
  process.argv[4] ?? "docs/7-wonders-duel-import-verification.md";

if (!srcPath) {
  console.error(
    "Usage: node scripts/historical/build-7-wonders-duel.mjs <transcription.json> [out.json] [out.md]",
  );
  process.exit(1);
}

const COMPONENTS = [
  "Blue cards",
  "Green cards",
  "Yellow cards",
  "Purple cards",
  "Wonders",
  "Progress tokens",
  "Coins (VP)",
  "Military",
];

function duelCardToComponentScores(values) {
  if (values.length !== COMPONENTS.length) {
    throw new Error(`Expected ${COMPONENTS.length} rows, got ${values.length}`);
  }
  const out = {};
  for (let i = 0; i < COMPONENTS.length; i++) out[COMPONENTS[i]] = values[i];
  return out;
}

function duelPlayedAt(isoDate, indexOnThatDay) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) throw new Error(`Bad card date: ${isoDate}`);
  const minute = indexOnThatDay * 30;
  return new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    19 + Math.floor(minute / 60),
    minute % 60,
    0,
    0,
  );
}

const src = JSON.parse(fs.readFileSync(srcPath, "utf8"));
const flags = [];
const seenOnDay = new Map();
const games = [];

for (const g of src.games) {
  const idx = seenOnDay.get(g.date) ?? 0;
  seenOnDay.set(g.date, idx + 1);
  const jScores = duelCardToComponentScores(g.J);
  const cScores = duelCardToComponentScores(g.C);
  const jSum = Object.values(jScores).reduce((a, b) => a + b, 0);
  const cSum = Object.values(cScores).reduce((a, b) => a + b, 0);
  if (jSum !== g.totalJ) {
    flags.push(`Game ${g.n} Jenna computed ${jSum} ≠ card ${g.totalJ}`);
  }
  if (cSum !== g.totalC) {
    flags.push(`Game ${g.n} Calvin computed ${cSum} ≠ card ${g.totalC}`);
  }
  const pointsWinner = g.totalJ === g.totalC ? "tie" : g.totalJ > g.totalC ? "J" : "C";
  if (g.greenBox !== pointsWinner && pointsWinner !== "tie") {
    flags.push(
      `Game ${g.n} greenBox ${g.greenBox} ≠ points winner ${pointsWinner}`,
    );
  }
  const military = g.n === 8;
  if (military) {
    flags.push(
      "Game 8: Calvin Military victory (instant) despite fewer points.",
    );
  }
  const played = duelPlayedAt(g.date, idx);
  const notes = [g.note].filter(Boolean);
  if (military) {
    notes.push("Imported as Calvin Military victory (instant).");
  }
  games.push({
    importKey: `7-wonders-duel-1:${g.n}`,
    n: g.n,
    playedAt: played.getTime(),
    dateStart: `${g.date} ${played.getHours().toString().padStart(2, "0")}:${played.getMinutes().toString().padStart(2, "0")}`,
    dateEnd: null,
    roundDates: [`${g.date}`],
    dateProvisional: false,
    notes: notes.length ? notes.join(" ") : undefined,
    pointsWinner,
    greenBox: g.greenBox,
    instantVictory: military ? "Military victory" : null,
    jSum,
    cSum,
    entries: [
      {
        playerName: "Jenna",
        componentScores: jScores,
        instantVictory: null,
      },
      {
        playerName: "Calvin",
        componentScores: cScores,
        instantVictory: military ? "Military victory" : null,
      },
    ],
  });
}

const payload = {
  gameName: "7 Wonders Duel",
  importBatch: "7-wonders-duel-1",
  players: ["Calvin", "Jenna"],
  status: "completed",
  pairingReconciles: true,
  expectedRoundDates: games.length,
  leftoverDateCount: 0,
  leftoverDates: [],
  layout: "paper-card",
  componentMapping: {
    cardRows:
      "blue, green, yellow, purple, wonders, progress tokens, coins, military → seed components by meaning (wonders before progress tokens on the card).",
  },
  ordering: {
    scoresFile: "oldest-first (card photos transcribed in play order)",
    datesFile: "none — each card is dated; playedAt = card date at 19:00, +30 min for later same-day games",
  },
  flags,
  scoresCount: games.length,
  datesCount: games.length,
  games: games.map((g) => ({
    importKey: g.importKey,
    playedAt: g.playedAt,
    dateStart: g.dateStart,
    dateEnd: g.dateEnd,
    roundDates: g.roundDates,
    dateProvisional: g.dateProvisional,
    notes: g.notes,
    entries: g.entries,
  })),
};

fs.mkdirSync(path.dirname(outJson), { recursive: true });
fs.writeFileSync(outJson, JSON.stringify(payload, null, 2) + "\n");

const md = [];
md.push("# 7 Wonders Duel historical import verification");
md.push("");
md.push("## Source");
md.push("");
md.push(
  "- 12 photographed paper score cards, transcribed (every column checked against the printed total).",
);
md.push(
  "- **No dates file.** `playedAt` is the date printed on the card at **19:00**. A second game on the same day is **19:30** so History order matches play order.",
);
md.push(
  "- Component mapping is **by meaning**, not seed-array order: card row 5 is wonders, row 6 is progress tokens (seed lists progress tokens before wonders).",
);
md.push("");
md.push("## Counts & flags");
md.push("");
md.push(`- Games: **${games.length}**`);
md.push(`- Date pairing: **card dates** (reconciles)`);
md.push("");
for (const f of flags) md.push(`- ⚠ ${f}`);
md.push("");
md.push("## Scores");
md.push("");
md.push(
  "| # | Date | Jenna Σ | Calvin Σ | Green box | Imported winner | Notes |",
);
md.push("|---:|---|---:|---:|---|---|---|");
for (const g of games) {
  const winner = g.instantVictory
    ? "Calvin (military instant)"
    : g.pointsWinner === "J"
      ? "Jenna (points)"
      : g.pointsWinner === "C"
        ? "Calvin (points)"
        : "tie";
  md.push(
    `| ${g.n} | ${g.dateStart} | ${g.jSum} | ${g.cSum} | ${g.greenBox === "J" ? "Jenna" : "Calvin"} | ${winner} | ${g.notes ?? ""} |`,
  );
}
md.push("");
md.push("## Import readiness");
md.push("");
md.push(
  flags.some((f) => f.includes("≠"))
    ? "Totals mismatch — do not import until fixed."
    : "All 12 computed totals match the cards. Game 8 is stored as Calvin **Military victory**. Ready to import (`pairingReconciles: true`).",
);
md.push("");
md.push(`Generated JSON: \`${outJson}\`.`);
md.push("");

fs.mkdirSync(path.dirname(outVerify), { recursive: true });
fs.writeFileSync(outVerify, md.join("\n"));
console.log(
  JSON.stringify(
    { games: games.length, flagCount: flags.length, outJson, outVerify },
    null,
    2,
  ),
);
