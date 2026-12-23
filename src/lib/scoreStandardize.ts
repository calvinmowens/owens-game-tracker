

import type { Game, Score } from "../data/types";

export type GameScoreDistribution = {
  gameId: string;

  playCount: number;

  n: number;
  mean: number;

  stdev: number;
};

export function populationStdev(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
    values.length;
  const stdev = Math.sqrt(variance);
  return stdev === 0 ? 0 : stdev;
}

export function zScore(value: number, mean: number, stdev: number): number {
  if (!Number.isFinite(stdev) || stdev === 0) return 0;
  return (value - mean) / stdev;
}

export function distributionsByGame(
  scores: Score[],
): Map<string, GameScoreDistribution> {
  const totals = new Map<string, number[]>();
  const playCount = new Map<string, number>();

  for (const score of scores) {
    playCount.set(score.gameId, (playCount.get(score.gameId) ?? 0) + 1);
    const list = totals.get(score.gameId) ?? [];
    for (const entry of score.entries) {
      list.push(entry.total);
    }
    totals.set(score.gameId, list);
  }

  const out = new Map<string, GameScoreDistribution>();
  for (const [gameId, values] of totals) {
    const plays = playCount.get(gameId) ?? 0;
    const n = values.length;
    const mean = n === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / n;
    const stdev = plays < 2 ? 0 : populationStdev(values);
    out.set(gameId, { gameId, playCount: plays, n, mean, stdev });
  }
  return out;
}

export type StandardizedTrendPoint = {
  ts: number;
  date: string;
  gameId: string;
  gameName: string;
  raw: number;
  z: number;
};

export function standardizedTrendPoints(
  scores: Score[],
  playerId: string,
  games: Game[],
  distributions: Map<string, GameScoreDistribution>,
): StandardizedTrendPoint[] {
  return scores
    .filter((score) => score.entries.some((entry) => entry.playerId === playerId))
    .map((score) => {
      const entry = score.entries.find((e) => e.playerId === playerId)!;
      const dist = distributions.get(score.gameId);
      const game = games.find((g) => g._id === score.gameId);
      return {
        ts: score.playedAt,
        date: new Date(score.playedAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        gameId: score.gameId,
        gameName: game?.name ?? "Unknown",
        raw: entry.total,
        z: dist ? zScore(entry.total, dist.mean, dist.stdev) : 0,
      };
    })
    .sort((a, b) => a.ts - b.ts || a.gameId.localeCompare(b.gameId));
}

export type MergedTrendRow = {
  date: string;
  ts: number;
  a?: number;
  b?: number;
  aRaw?: number;
  bRaw?: number;
  aGame?: string;
  bGame?: string;
};

export function mergeStandardizedTrends(
  a: StandardizedTrendPoint[],
  b: StandardizedTrendPoint[],
): MergedTrendRow[] {
  const map = new Map<number, MergedTrendRow>();
  for (const point of a) {
    const existing = map.get(point.ts);
    map.set(point.ts, {
      date: point.date,
      ts: point.ts,
      ...existing,
      a: point.z,
      aRaw: point.raw,
      aGame: point.gameName,
    });
  }
  for (const point of b) {
    const existing = map.get(point.ts) ?? {
      date: point.date,
      ts: point.ts,
    };
    map.set(point.ts, {
      ...existing,
      b: point.z,
      bRaw: point.raw,
      bGame: point.gameName,
      date: existing.date || point.date,
    });
  }
  return [...map.values()].sort((x, y) => x.ts - y.ts);
}

export function formatZScorePhrase(z: number): string {
  if (!Number.isFinite(z) || Math.abs(z) < 0.005) return "typical (0 SD)";
  const abs = Math.abs(z).toFixed(2);
  return z > 0 ? `${abs} SD above typical` : `${abs} SD below typical`;
}

export const TREND_ROLLING_WINDOW = 8;

export const TREND_Z_CLAMP = 3;

export function pinZ(
  z: number | undefined,
  clamp: number = TREND_Z_CLAMP,
): number | undefined {
  if (z === undefined || !Number.isFinite(z)) return undefined;
  if (z > clamp) return clamp;
  if (z < -clamp) return -clamp;
  return z;
}

export function rollingAverage(
  values: ReadonlyArray<number | undefined>,
  window: number,
): Array<number | undefined> {
  const size = Math.max(1, Math.floor(window));
  const defined: number[] = [];
  return values.map((value) => {
    if (value === undefined || !Number.isFinite(value)) return undefined;
    defined.push(value);
    const slice = defined.slice(-size);
    return slice.reduce((sum, item) => sum + item, 0) / slice.length;
  });
}

export type TrendChartRow = MergedTrendRow & {
  i: number;
  aAvg?: number;
  bAvg?: number;
  aPlot?: number;
  bPlot?: number;
  aAvgPlot?: number;
  bAvgPlot?: number;
};

export function withTrendDisplay(
  rows: MergedTrendRow[],
  window: number = TREND_ROLLING_WINDOW,
  clamp: number = TREND_Z_CLAMP,
): TrendChartRow[] {
  const aAvg = rollingAverage(
    rows.map((row) => row.a),
    window,
  );
  const bAvg = rollingAverage(
    rows.map((row) => row.b),
    window,
  );
  return rows.map((row, i) => {
    const aRoll = aAvg[i];
    const bRoll = bAvg[i];
    return {
      ...row,
      i,
      ...(aRoll !== undefined ? { aAvg: aRoll, aAvgPlot: pinZ(aRoll, clamp) } : {}),
      ...(bRoll !== undefined ? { bAvg: bRoll, bAvgPlot: pinZ(bRoll, clamp) } : {}),
      ...(row.a !== undefined ? { aPlot: pinZ(row.a, clamp) } : {}),
      ...(row.b !== undefined ? { bPlot: pinZ(row.b, clamp) } : {}),
    };
  });
}

export function evenlySpacedPicks<T>(
  items: readonly T[],
  maxTicks: number,
): T[] {
  if (items.length === 0 || maxTicks < 1) return [];
  if (items.length <= maxTicks) return [...items];
  const out: T[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < maxTicks; i++) {
    const idx = Math.round((i * (items.length - 1)) / (maxTicks - 1));
    if (seen.has(idx)) continue;
    seen.add(idx);
    out.push(items[idx]!);
  }
  return out;
}

export function nearestTrendRowAtX(
  rows: readonly TrendChartRow[],
  x: number | string | null | undefined,
): TrendChartRow | undefined {
  if (rows.length === 0 || x === null || x === undefined || x === "") {
    return undefined;
  }
  const target = typeof x === "number" ? x : Number(x);
  if (!Number.isFinite(target)) return undefined;

  let best = rows[0]!;
  let bestDist = Math.abs(best.i - target);
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]!;
    const dist = Math.abs(row.i - target);
    if (dist < bestDist) {
      best = row;
      bestDist = dist;
    }
  }
  return best;
}
