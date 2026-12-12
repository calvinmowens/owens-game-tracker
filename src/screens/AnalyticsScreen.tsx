import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { useData } from "../data/DataProvider";
import {
  DATE_RANGES,
  filterScores,
  headToHead,
  perGameBreakdown,
  statsForPlayer,
  trendPoints,
  type DateRangeKey,
} from "../lib/analytics";

export function AnalyticsScreen() {
  const { scores, games, players } = useData();

  const calvin = players.find((p) => p.name === "Calvin");
  const jenna = players.find((p) => p.name === "Jenna");

  const [range, setRange] = useState<DateRangeKey>("all");
  const [gameFilter, setGameFilter] = useState<string>("all");
  const [aId, setAId] = useState(calvin?._id ?? players[0]?._id ?? "");
  const [bId, setBId] = useState(jenna?._id ?? players[1]?._id ?? "");

  const filtered = useMemo(
    () =>
      filterScores(scores, {
        range,
        gameIds: gameFilter === "all" ? null : [gameFilter],
      }),
    [scores, range, gameFilter],
  );

  const aStats = statsForPlayer(filtered, aId);
  const bStats = statsForPlayer(filtered, bId);
  const h2h = headToHead(filtered, aId, bId);
  const breakdown = perGameBreakdown(filtered, games, aId, bId);

  const aTrend = trendPoints(filtered, aId);
  const bTrend = trendPoints(filtered, bId);
  const chartData = mergeTrends(aTrend, bTrend);

  const aPlayer = players.find((p) => p._id === aId);
  const bPlayer = players.find((p) => p._id === bId);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Owens Game Tracker</p>
          <h1>Analytics</h1>
        </div>
      </header>

      <div className="filters">
        <label className="field">
          <span>Date range</span>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as DateRangeKey)}
          >
            {DATE_RANGES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Game</span>
          <select
            value={gameFilter}
            onChange={(e) => setGameFilter(e.target.value)}
          >
            <option value="all">All games</option>
            {games.map((g) => (
              <option key={g._id} value={g._id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Player A</span>
          <select value={aId} onChange={(e) => setAId(e.target.value)}>
            {players.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Player B</span>
          <select value={bId} onChange={(e) => setBId(e.target.value)}>
            {players.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="compare-row">
        <StatCard
          playerName={aPlayer?.name ?? "A"}
          photoUrl={aPlayer?.photoUrl}
          stats={aStats}
        />
        <StatCard
          playerName={bPlayer?.name ?? "B"}
          photoUrl={bPlayer?.photoUrl}
          stats={bStats}
        />
      </section>

      <section className="panel">
        <h2>Head to head</h2>
        <p className="lede tight">
          {h2h.played} games · {aPlayer?.name} {h2h.aWins} – {h2h.bWins}{" "}
          {bPlayer?.name}
          {h2h.ties ? ` · ${h2h.ties} tie${h2h.ties === 1 ? "" : "s"}` : ""}
        </p>
        <div className="h2h-bar" aria-hidden>
          <div
            className="h2h-bar__a"
            style={{
              flex: h2h.aWins || (h2h.played === 0 ? 1 : 0.0001),
            }}
          />
          <div
            className="h2h-bar__b"
            style={{
              flex: h2h.bWins || (h2h.played === 0 ? 1 : 0.0001),
            }}
          />
        </div>
      </section>

      <section className="panel">
        <h2>Score trend</h2>
        {chartData.length === 0 ? (
          <p className="muted">Log some scores to see trends.</p>
        ) : (
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid stroke="#e8e8e8" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={36} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="a"
                  name={aPlayer?.name ?? "A"}
                  stroke="#111"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="b"
                  name={bPlayer?.name ?? "B"}
                  stroke="#2d6a4f"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Per-game breakdown</h2>
        {breakdown.length === 0 ? (
          <p className="muted">No head-to-head games in this filter.</p>
        ) : (
          <table className="simple-table">
            <thead>
              <tr>
                <th>Game</th>
                <th>{aPlayer?.name}</th>
                <th>{bPlayer?.name}</th>
                <th>Played</th>
              </tr>
            </thead>
            <tbody>
              {breakdown.map((row) => (
                <tr key={row.gameId}>
                  <td>{row.gameName}</td>
                  <td className="score-win">{row.aWins}</td>
                  <td className="score-loss">{row.bWins}</td>
                  <td>{row.played}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function StatCard({
  playerName,
  photoUrl,
  stats,
}: {
  playerName: string;
  photoUrl?: string;
  stats: ReturnType<typeof statsForPlayer>;
}) {
  return (
    <div className="stat-card">
      <div className="stat-card__head">
        <PlayerAvatar name={playerName} photoUrl={photoUrl} size={40} />
        <strong>{playerName}</strong>
      </div>
      <dl className="stat-grid">
        <div>
          <dt>Wins</dt>
          <dd>{stats.wins}</dd>
        </div>
        <div>
          <dt>Win rate</dt>
          <dd>{Math.round(stats.winRate * 100)}%</dd>
        </div>
        <div>
          <dt>Avg</dt>
          <dd>{stats.gamesPlayed ? stats.averageScore.toFixed(0) : "—"}</dd>
        </div>
        <div>
          <dt>High</dt>
          <dd>{stats.gamesPlayed ? stats.highScore : "—"}</dd>
        </div>
      </dl>
    </div>
  );
}

function mergeTrends(
  a: Array<{ date: string; total: number; ts: number }>,
  b: Array<{ date: string; total: number; ts: number }>,
) {
  const map = new Map<
    number,
    { date: string; ts: number; a?: number; b?: number }
  >();
  for (const point of a) {
    const existing = map.get(point.ts);
    map.set(point.ts, {
      date: point.date,
      ts: point.ts,
      ...existing,
      a: point.total,
    });
  }
  for (const point of b) {
    const existing = map.get(point.ts) ?? {
      date: point.date,
      ts: point.ts,
    };
    map.set(point.ts, { ...existing, b: point.total, date: point.date });
  }
  return [...map.values()].sort((x, y) => x.ts - y.ts);
}
