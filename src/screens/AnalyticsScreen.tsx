import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DateRangeGameFilters } from "../components/DateRangeGameFilters";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { readableInkColor } from "../data/artConfig";
import { useData } from "../data/DataProvider";
import {
  filterScores,
  headToHead,
  perGameBreakdown,
  statsForPlayer,
  totalGamesPlayed,
  winsBucketGranularity,
  winsOverTime,
  winsOverTimeChartData,
  type DateRangeKey,
} from "../lib/analytics";
import {
  componentStatsForGame,
  formatScoreStat,
} from "../lib/componentStats";
import { resolvePlayerColor } from "../lib/playerColor";
import {
  distributionsByGame,
  formatZScorePhrase,
  mergeStandardizedTrends,
  standardizedTrendPoints,
  type MergedTrendRow,
} from "../lib/scoreStandardize";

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

  const totalPlayed = totalGamesPlayed(filtered);
  const aStats = statsForPlayer(filtered, aId);
  const bStats = statsForPlayer(filtered, bId);
  const h2h = headToHead(filtered, aId, bId);
  const breakdown = perGameBreakdown(filtered, games, aId, bId);

  const selectedGame =
    gameFilter === "all" ? undefined : games.find((g) => g._id === gameFilter);

  const chartData = useMemo(() => {
    const distributions = distributionsByGame(filtered);
    return mergeStandardizedTrends(
      standardizedTrendPoints(filtered, aId, games, distributions),
      standardizedTrendPoints(filtered, bId, games, distributions),
    );
  }, [filtered, aId, bId, games]);
  const yScale = useMemo(() => sdAxisScale(chartData), [chartData]);

  const componentRows = useMemo(() => {
    if (!selectedGame) return [];
    return componentStatsForGame(
      filtered,
      selectedGame.components,
      aId,
      bId,
    );
  }, [filtered, selectedGame, aId, bId]);

  const granularity = winsBucketGranularity(range);
  const winsRows = useMemo(
    () =>
      winsOverTime(
        filtered,
        players.map((p) => p._id),
        granularity,
      ),
    [filtered, players, granularity],
  );
  const winsChart = useMemo(() => winsOverTimeChartData(winsRows), [winsRows]);

  const aPlayer = players.find((p) => p._id === aId);
  const bPlayer = players.find((p) => p._id === bId);
  const aColor = resolvePlayerColor(
    aPlayer?.color,
    players.findIndex((p) => p._id === aId),
  );
  const bColor = resolvePlayerColor(
    bPlayer?.color,
    players.findIndex((p) => p._id === bId),
  );

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Owens Game Tracker</p>
          <h1>Analytics</h1>
        </div>
      </header>

      <div className="filters">
        <DateRangeGameFilters
          range={range}
          onRangeChange={setRange}
          gameFilter={gameFilter}
          onGameFilterChange={setGameFilter}
          games={games}
        />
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

      <section className="stat-hero" aria-label="Total games played">
        <p className="stat-hero__label">Total games played</p>
        <p className="stat-hero__value">{totalPlayed}</p>
        <p className="stat-hero__sub muted">
          Completed games in the current filters
        </p>
      </section>

      <section className="compare-row">
        <StatCard
          playerName={aPlayer?.name ?? "A"}
          photoUrl={aPlayer?.photoUrl}
          color={aColor}
          stats={aStats}
        />
        <StatCard
          playerName={bPlayer?.name ?? "B"}
          photoUrl={bPlayer?.photoUrl}
          color={bColor}
          stats={bStats}
        />
      </section>

      <section className="panel">
        <h2>Wins over time</h2>
        <p className="lede tight">
          Bucketed by{" "}
          {granularity === "day"
            ? "day"
            : granularity === "week"
              ? "week"
              : "month"}
          . Ties and non-wins count as zero.
        </p>
        {winsChart.length === 0 ? (
          <p className="muted">Log some scores to see wins over time.</p>
        ) : (
          <div className="chart-wrap chart-wrap--tall">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={winsChart}
                margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
              >
                <CartesianGrid stroke="#e8e8e8" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11 }}
                  width={28}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {players.map((p, index) => (
                  <Bar
                    key={p._id}
                    dataKey={p._id}
                    name={p.name}
                    fill={resolvePlayerColor(p.color, index)}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={28}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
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
              background: aColor,
            }}
          />
          <div
            className="h2h-bar__b"
            style={{
              flex: h2h.bWins || (h2h.played === 0 ? 1 : 0.0001),
              background: bColor,
            }}
          />
        </div>
      </section>

      <section className="panel" aria-label="Score trend">
        <h2>Score trend</h2>
        <p className="lede tight">
          Standard deviations from game average. 0 is typical for that game
          {selectedGame ? ` (${selectedGame.name})` : ""}; +1 is one standard
          deviation above. Hover a point for the raw score.
        </p>
        {chartData.length === 0 ? (
          <p className="muted">Log some scores to see trends.</p>
        ) : (
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart
                data={chartData}
                margin={{ top: 8, right: 8, left: 4, bottom: 8 }}
              >
                <CartesianGrid stroke="#e8e8e8" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  width={32}
                  ticks={yScale.ticks}
                  domain={yScale.domain}
                  interval={0}
                  tickFormatter={formatSdTick}
                />
                <ReferenceLine y={0} stroke="#c8c8c4" strokeDasharray="4 4" />
                <Tooltip
                  content={<ScoreTrendTooltip />}
                  wrapperStyle={{ outline: "none", zIndex: 2 }}
                  offset={8}
                />
                <Legend />
                <Line
                  type="linear"
                  dataKey="a"
                  name={aPlayer?.name ?? "A"}
                  stroke={aColor}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="linear"
                  dataKey="b"
                  name={bPlayer?.name ?? "B"}
                  stroke={bColor}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {selectedGame ? (
        <section className="panel">
          <h2>Score by component</h2>
          <p className="lede tight">
            Average and high for completed {selectedGame.name} games in this
            filter.
          </p>
          {componentRows.every(
            (row) => row.a.gamesPlayed === 0 && row.b.gamesPlayed === 0,
          ) ? (
            <p className="muted">No completed games in this filter.</p>
          ) : (
            <table className="simple-table component-stats">
              <thead>
                <tr>
                  <th>Component</th>
                  <th style={{ color: readableInkColor(aColor) }}>
                    {aPlayer?.name ?? "A"}
                    <span className="component-stats__sub">Avg / high</span>
                  </th>
                  <th style={{ color: readableInkColor(bColor) }}>
                    {bPlayer?.name ?? "B"}
                    <span className="component-stats__sub">Avg / high</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {componentRows.map((row) => (
                  <tr
                    key={row.key}
                    className={row.isTotal ? "component-stats__total" : undefined}
                  >
                    <td>{row.label}</td>
                    <td style={{ color: readableInkColor(aColor) }}>
                      {formatScoreStat(row.a.avg)}
                      <span className="component-stats__high">
                        {" "}
                        / {formatScoreStat(row.a.high)}
                      </span>
                    </td>
                    <td style={{ color: readableInkColor(bColor) }}>
                      {formatScoreStat(row.b.avg)}
                      <span className="component-stats__high">
                        {" "}
                        / {formatScoreStat(row.b.high)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}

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
                  <td
                    className="breakdown-wins"
                    style={{ color: readableInkColor(aColor) }}
                  >
                    {row.aWins}
                  </td>
                  <td
                    className="breakdown-wins"
                    style={{ color: readableInkColor(bColor) }}
                  >
                    {row.bWins}
                  </td>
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
  color,
  stats,
}: {
  playerName: string;
  photoUrl?: string;
  color: string;
  stats: ReturnType<typeof statsForPlayer>;
}) {
  return (
    <div className="stat-card" style={{ borderTop: `3px solid ${color}` }}>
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
          <dt>Current streak</dt>
          <dd>{stats.gamesPlayed ? stats.currentStreak : "—"}</dd>
        </div>
        <div>
          <dt>High streak</dt>
          <dd>{stats.gamesPlayed ? stats.bestStreak : "—"}</dd>
        </div>
      </dl>
    </div>
  );
}

function formatSdTick(value: number): string {
  if (!Number.isFinite(value)) return "";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Symmetric SD axis with ticks that always include 0 (typical). */
function sdAxisScale(rows: MergedTrendRow[]): {
  domain: [number, number];
  ticks: number[];
} {
  const values = rows
    .flatMap((row) => [row.a, row.b])
    .filter(
      (value): value is number =>
        typeof value === "number" && Number.isFinite(value),
    );
  const maxAbs = Math.max(1, ...values.map((value) => Math.abs(value)));
  const step = maxAbs <= 1.5 ? 0.5 : 1;
  const edge = Math.ceil(maxAbs / step) * step;
  const ticks: number[] = [];
  for (let value = -edge; value <= edge + 1e-9; value += step) {
    ticks.push(Number(value.toFixed(1)));
  }
  return { domain: [-edge, edge], ticks };
}

function ScoreTrendTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{
    dataKey?: string | number;
    name?: string;
    value?: number;
    color?: string;
    payload?: MergedTrendRow;
  }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__date">{label}</p>
      {payload.map((item) => {
        const isA = item.dataKey === "a";
        const raw = isA ? row.aRaw : row.bRaw;
        const game = isA ? row.aGame : row.bGame;
        const z = typeof item.value === "number" ? item.value : 0;
        return (
          <p
            key={String(item.dataKey)}
            className="chart-tooltip__row"
            style={{ color: item.color }}
          >
            <strong>{item.name}</strong>
            {game ? ` · ${game}` : null}
            <br />
            {formatZScorePhrase(z)}
            {raw !== undefined ? ` · scored ${formatScoreStat(raw)}` : null}
          </p>
        );
      })}
    </div>
  );
}
