import { describe, expect, it } from "vitest";
import { SEED_GAMES } from "../data/seedGames";
import { computeTotal } from "./scoring";
import {
  makeImportKey,
  mapRoundToScores,
  pairRoundCountsWithDates,
  parseDatesFromLines,
  parseDateLinesOldestFirst,
  parseGames,
  parseRound,
  rtfToLines,
  scoresFromPlayerRounds,
  scoresFromPlusChain,
  duelCardToComponentScores,
  duelPlayedAt,
  DUEL_CARD_ROW_COMPONENTS,
} from "./historicalParse";

function seedComponents(gameName: string): string[] {
  const game = SEED_GAMES.find((g) => g.name === gameName);
  expect(game, `seed catalog missing ${gameName}`).toBeTruthy();
  return game!.components;
}

const SAMPLE_RTF = `{\\rtf1\\ansi
JENNA\\par
900 + 500 | 1,400\\par
355\\par
CALVIN\\par
800 + 400 | 1,200\\par
-100\\par
________\\par
}`;

describe("RTF / text score parsing", () => {
  it("parses split, pipe-only, single, and negative lines", () => {
    expect(parseRound("900 + 500 | 1,400")).toEqual({
      kind: "split",
      books: 900,
      cards: 500,
      total: 1400,
    });
    expect(parseRound("355 | 355")).toEqual({
      kind: "pipe-only",
      books: 0,
      cards: 355,
      total: 355,
    });
    expect(parseRound("-335")).toEqual({
      kind: "single",
      books: null,
      cards: null,
      total: -335,
      raw: -335,
    });
    expect(parseRound("not a score").kind).toBe("unparsed");
  });

  it("strips RTF junk and reads Jenna/Calvin blocks", () => {
    const games = parseGames(rtfToLines(SAMPLE_RTF));
    expect(games).toHaveLength(1);
    expect(games[0]?.players.Jenna?.rounds).toHaveLength(1);
    expect(games[0]?.players.Calvin?.rounds).toHaveLength(1);
    // Trailing lone number is the file's final total, not a round.
    expect(games[0]?.players.Jenna?.final).toBe(355);
    expect(games[0]?.players.Calvin?.final).toBe(-100);
  });

  it("maps parsed rounds onto seed component keys (not hard-coded names)", () => {
    const components = seedComponents("Hand & Foot");
    const split = mapRoundToScores(
      parseRound("900 + 500 | 1,400"),
      0,
      components,
    );
    expect(computeTotal(split, components)).toBe(1400);
    const keys = Object.keys(split);
    expect(keys).toHaveLength(2);
    expect(split[keys[0]!]).toBe(900);
    expect(split[keys[1]!]).toBe(500);

    const single = mapRoundToScores(parseRound("-335"), 0, components);
    expect(computeTotal(single, components)).toBe(-335);
    expect(single[keys[0]!]).toBe(0);
    expect(single[keys[1]!]).toBe(-335);
  });

  it("parses plus-chain lines for round-total games", () => {
    const chain = parseRound("78 + 83 + 75 = 236");
    expect(chain.kind).toBe("plus-chain");
    if (chain.kind !== "plus-chain") return;
    expect(chain.parts).toEqual([78, 83, 75]);
    expect(chain.fileFinal).toBe(236);
  });

  it("maps Jaipur plus-chains onto Round 1–4", () => {
    const components = seedComponents("Jaipur");
    expect(components).toEqual(["Round 1", "Round 2", "Round 3", "Round 4"]);
    const three = scoresFromPlayerRounds(
      [parseRound("78 + 83 + 75 = 236")],
      components,
    );
    expect(three).toEqual({
      "Round 1": 78,
      "Round 2": 83,
      "Round 3": 75,
      "Round 4": 0,
    });
    expect(computeTotal(three, components)).toBe(236);

    const { componentScores, extra } = scoresFromPlusChain(
      [80, 66, 60, 77],
      components,
    );
    expect(componentScores).toEqual({
      "Round 1": 80,
      "Round 2": 66,
      "Round 3": 60,
      "Round 4": 77,
    });
    expect(extra).toEqual([]);
    expect(computeTotal(componentScores, components)).toBe(283);
  });
});

describe("date pairing", () => {
  it("rolls yearless rows forward across December → January", () => {
    const dates = parseDateLinesOldestFirst([
      "31 Dec 2025, 12:00",
      "1 Jan, 12:05",
    ]);
    expect(dates).toHaveLength(2);
    expect(dates[0]?.getFullYear()).toBe(2025);
    expect(dates[0]?.getMonth()).toBe(11);
    expect(dates[1]?.getFullYear()).toBe(2026);
    expect(dates[1]?.getMonth()).toBe(0);
  });

  it("infers a year for a fully yearless newest-first file", () => {
    const { dates, newestFirst, yearInferred } = parseDatesFromLines(
      ["4 Oct, 18:01", "4 Oct, 17:46", "29 Aug, 20:19"],
      2026,
    );
    expect(newestFirst).toBe(true);
    expect(yearInferred).toBe(true);
    expect(dates[0]?.getFullYear()).toBe(2026);
    expect(dates[0]?.getMonth()).toBe(7);
    expect(dates[dates.length - 1]?.getMonth()).toBe(9);
  });

  it("treats a newest-first dates file as oldest-first after reverse", () => {
    const { dates, newestFirst } = parseDatesFromLines([
      "10 Jan 2025, 12:00",
      "9 Jan 2025, 11:00",
      "8 Jan 2025, 10:00",
    ]);
    expect(newestFirst).toBe(true);
    expect(dates.map((d) => d.getDate())).toEqual([8, 9, 10]);
  });

  it("assigns a contiguous date segment per game by round count", () => {
    const dates = ["a", "b", "c", "d", "e", "f", "g"];
    const { segments, leftover } = pairRoundCountsWithDates(dates, [2, 4]);
    expect(segments[0]).toEqual({ dates: ["a", "b"], incomplete: false });
    expect(segments[1]).toEqual({
      dates: ["c", "d", "e", "f"],
      incomplete: false,
    });
    expect(leftover).toEqual(["g"]);
  });

  it("flags an incomplete segment when dates run out", () => {
    const { segments, leftover } = pairRoundCountsWithDates(["a"], [2]);
    expect(segments[0]?.incomplete).toBe(true);
    expect(segments[0]?.dates).toEqual(["a"]);
    expect(leftover).toEqual([]);
  });
});

describe("importKey", () => {
  it("numbers games within a batch", () => {
    expect(makeImportKey("hand-and-foot-1", 1)).toBe("hand-and-foot-1:1");
    expect(makeImportKey("hand-and-foot-1", 42)).toBe("hand-and-foot-1:42");
  });
});

describe("end-to-end fixture: two rounds + dates", () => {
  it("pairs one game's rounds with the oldest date segment", () => {
    const components = seedComponents("Hand & Foot");
    const text = `JENNA
900 + 500 | 1,400
100 + 50 | 150
1,550
CALVIN
800 + 400 | 1,200
90 + 40 | 130
1,330
________`;
    const games = parseGames(text.split("\n"));
    expect(games).toHaveLength(1);
    const jenna = scoresFromPlayerRounds(
      games[0]!.players.Jenna!.rounds,
      components,
    );
    const calvin = scoresFromPlayerRounds(
      games[0]!.players.Calvin!.rounds,
      components,
    );
    expect(computeTotal(jenna, components)).toBe(1550);
    expect(computeTotal(calvin, components)).toBe(1330);

    const dateLines = [
      "10 Jan 2025, 14:00",
      "10 Jan 2025, 13:00",
      "10 Jan 2025, 12:00",
    ];
    const { dates } = parseDatesFromLines(dateLines);
    const roundCount = Math.max(
      games[0]!.players.Jenna!.rounds.length,
      games[0]!.players.Calvin!.rounds.length,
    );
    const { segments, leftover } = pairRoundCountsWithDates(dates, [
      roundCount,
    ]);
    expect(roundCount).toBe(2);
    expect(segments[0]?.dates).toHaveLength(2);
    expect(segments[0]?.dates[0]?.getHours()).toBe(12);
    expect(leftover).toHaveLength(1);
    expect(makeImportKey("fixture-batch", 1)).toBe("fixture-batch:1");
  });
});

describe("7 Wonders Duel paper cards", () => {
  it("maps card rows by meaning (wonders before progress tokens)", () => {
    const components = seedComponents("7 Wonders Duel");
    for (const name of DUEL_CARD_ROW_COMPONENTS) {
      expect(components).toContain(name);
    }
    const scores = duelCardToComponentScores([31, 5, 6, 16, 9, 0, 13, 5]);
    expect(scores["Wonders"]).toBe(9);
    expect(scores["Progress tokens"]).toBe(0);
    expect(computeTotal(scores, components)).toBe(85);
  });

  it("staggers same-day games by 30 minutes after 19:00", () => {
    const a = duelPlayedAt("2026-11-30", 0);
    const b = duelPlayedAt("2026-11-30", 1);
    expect(b - a).toBe(30 * 60 * 1000);
    expect(new Date(a).getHours()).toBe(19);
    expect(new Date(b).getMinutes()).toBe(30);
  });
});
