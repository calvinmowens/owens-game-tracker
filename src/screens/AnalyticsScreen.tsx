import { useEffect, useMemo, useState } from "react";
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
  evenlySpacedPicks,
  formatZScorePhrase,
  mergeStandardizedTrends,
  standardizedTrendPoints,
  TREND_ROLLING_WINDOW,
  TREND_Z_CLAMP,
  withTrendDisplay,
  type TrendChartRow,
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
    return withTrendDisplay(
      mergeStandardizedTrends(
        standardizedTrendPoints(filtered, aId, games, distributions),
        standardizedTrendPoints(filtered, bId, games, distributions),
      ),
    );
  }, [filtered, aId, bId, games]);
  const yScale = useMemo(() => sdAxisScale(chartData), [chartData]);
  const xTicks = useMemo(
    () => evenlySpacedPicks(chartData.map((row) => row.i), 5),
    [chartData],
  );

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
  const aLineWidth = trendStrokeWidth(aColor);
  const bLineWidth = trendStrokeWidth(bColor);
  const [pickedTrend, setPickedTrend] = useState<TrendChartRow | null>(null);

  useEffect(() => {
    setPickedTrend(null);
  }, [filtered, aId, bId]);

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
          Standard deviations from game average. Dots are individual games; the
          line is a rolling average of the last {TREND_ROLLING_WINDOW} games.
          Tap a point for the date, game, and raw score.
        </p>
        {chartData.length === 0 ? (
          <p className="muted">Log some scores to see trends.</p>
        ) : (
          <div className="chart-wrap chart-wrap--trend">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={chartData}
                margin={{ top: 8, right: 8, left: 2, bottom: 4 }}
                onMouseMove={(state) => {
                  const index = Number(state.activeLabel);
                  const row = Number.isInteger(index)
                    ? chartData[index]
                    : undefined;
                  if (row) setPickedTrend(row);
                }}
                onClick={(state) => {
                  const index = Number(state.activeLabel);
                  const row = Number.isInteger(index)
                    ? chartData[index]
                    : undefined;
                  if (row) setPickedTrend(row);
                }}
              >
                <CartesianGrid stroke="#f0f0ec" vertical={false} />
                <XAxis
                  dataKey="i"
                  type="number"
                  domain={[0, Math.max(0, chartData.length - 1)]}
                  ticks={xTicks}
                  interval={0}
                  padding={{ left: 10, right: 14 }}
                  tick={{ fontSize: 12 }}
                  tickFormatter={(index: number) =>
                    chartData[index]?.date ?? ""
                  }
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  width={36}
                  ticks={yScale.ticks}
                  domain={yScale.domain}
                  interval={0}
                  tickFormatter={formatSdTick}
                />
                <ReferenceLine y={0} stroke="#c5c5c0" strokeWidth={1.25} />
                <Tooltip
                  content={() => null}
                  cursor={{ stroke: "#c8c8c4", strokeWidth: 1 }}
                  wrapperStyle={{ display: "none" }}
                />
                <Legend wrapperStyle={{ fontSize: 13, paddingTop: 4 }} />
                <Line
                  type="linear"
                  dataKey="aPlot"
                  name={aPlayer?.name ?? "A"}
                  legendType="none"
                  stroke="none"
                  isAnimationActive={false}
                  dot={faintDot(aColor)}
                  activeDot={touchDot(aColor)}
                />
                <Line
                  type="linear"
                  dataKey="bPlot"
                  name={bPlayer?.name ?? "B"}
                  legendType="none"
                  stroke="none"
                  isAnimationActive={false}
                  dot={faintDot(bColor)}
                  activeDot={touchDot(bColor)}
                />
                {trendAverageLines({
                  dataKey: "aAvgPlot",
                  name: aPlayer?.name ?? "A",
                  color: aColor,
                  width: aLineWidth,
                })}
                {trendAverageLines({
                  dataKey: "bAvgPlot",
                  name: bPlayer?.name ?? "B",
                  color: bColor,
                  width: bLineWidth,
                })}
              </LineChart>
            </ResponsiveContainer>
            <TrendReadout
              row={pickedTrend}
              aName={aPlayer?.name ?? "A"}
              bName={bPlayer?.name ?? "B"}
              aColor={aColor}
              bColor={bColor}
            />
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
  if (value === 0) return "Avg";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Integer SD axis, at least ±1, at most ±clamp, fitted to the plotted values. */
function sdAxisScale(rows: TrendChartRow[]): {
  domain: [number, number];
  ticks: number[];
} {
  const values = rows
    .flatMap((row) => [row.aPlot, row.bPlot, row.aAvgPlot, row.bAvgPlot])
    .filter(
      (value): value is number =>
        typeof value === "number" && Number.isFinite(value),
    );
  const dataMax = values.length
    ? Math.max(...values.map((value) => Math.abs(value)))
    : 1;
  const edge = Math.min(
    TREND_Z_CLAMP,
    Math.max(1.5, Math.ceil(dataMax * 2) / 2),
  );
  const tickMax = Math.floor(edge);
  const ticks: number[] = [];
  for (let value = -tickMax; value <= tickMax; value += 1) {
    ticks.push(value);
  }
  return { domain: [-edge, edge], ticks };
}

function isLightPlayerColor(color: string): boolean {
  return readableInkColor(color).toLowerCase() !== color.trim().toLowerCase();
}

function faintDot(color: string) {
  const light = isLightPlayerColor(color);
  return {
    r: light ? 2.5 : 2,
    fill: color,
    fillOpacity: light ? 0.75 : 0.42,
    stroke: "none",
  };
}

function touchDot(color: string) {
  return {
    r: 7,
    fill: color,
    fillOpacity: 0.95,
    stroke: "#fff",
    strokeWidth: 1.5,
  };
}

/** Pale swatches (chartreuse/lime) get a thicker rolling-average line. */
function trendStrokeWidth(color: string): number {
  return isLightPlayerColor(color) ? 3.7 : 3.1;
}

/**
 * Rolling-average line in the stored player color. Light swatches get a
 * slightly darker halo underneath so lime stays lime on white.
 */
function trendAverageLines({
  dataKey,
  name,
  color,
  width,
}: {
  dataKey: string;
  name: string;
  color: string;
  width: number;
}) {
  const line = (
    <Line
      key={dataKey}
      type="monotone"
      dataKey={dataKey}
      name={name}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      isAnimationActive={false}
      dot={false}
      activeDot={false}
      connectNulls
    />
  );
  if (!isLightPlayerColor(color)) return [line];
  return [
    <Line
      key={`${dataKey}-halo`}
      type="monotone"
      dataKey={dataKey}
      legendType="none"
      stroke={readableInkColor(color)}
      strokeWidth={width + 2.4}
      strokeLinecap="round"
      isAnimationActive={false}
      dot={false}
      activeDot={false}
      connectNulls
    />,
    line,
  ];
}

function formatTrendDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function TrendReadout({
  row,
  aName,
  bName,
  aColor,
  bColor,
}: {
  row: TrendChartRow | null;
  aName: string;
  bName: string;
  aColor: string;
  bColor: string;
}) {
  if (!row) {
    return (
      <p className="trend-readout muted">
        Tap a game for date, raw score, and z-score.
      </p>
    );
  }

  const players = [
    {
      key: "a" as const,
      name: aName,
      color: readableInkColor(aColor),
      z: row.a,
      raw: row.aRaw,
      game: row.aGame,
    },
    {
      key: "b" as const,
      name: bName,
      color: readableInkColor(bColor),
      z: row.b,
      raw: row.bRaw,
      game: row.bGame,
    },
  ].filter((player) => player.z !== undefined);

  return (
    <div className="trend-readout" aria-live="polite">
      <p className="trend-readout__date">{formatTrendDate(row.ts)}</p>
      {players.map((player) => (
        <p
          key={player.key}
          className="trend-readout__row"
          style={{ color: player.color }}
        >
          <strong>{player.name}</strong>
          {player.game ? ` · ${player.game}` : null}
          <br />
          {player.raw !== undefined
            ? `Scored ${formatScoreStat(player.raw)}`
            : null}
          {player.z !== undefined ? ` · ${formatZScorePhrase(player.z)}` : null}
        </p>
      ))}
    </div>
  );
}
