import { useMemo, useState } from "react";
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart
} from "recharts";
import ChartExport from "./ChartExport";
import "./chart.css";

const formatMoney = (value) => `GHS ${Number(value || 0).toLocaleString()}`;

export default function LineChart({
  data,
  chartId = "line-chart",
  embedded = false,
  onRefresh
}) {
  const [showPrevious, setShowPrevious] = useState(true);
  const [showTarget, setShowTarget] = useState(false);

  const resolvedData = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const hasData = resolvedData.length > 0;
  const hasTimeAxis = hasData && resolvedData.some((item) => item.time);
  const chartMinWidth = Math.max(680, resolvedData.length * (hasTimeAxis ? 42 : 36));

  const stats = useMemo(() => {
    const safeCount = resolvedData.length || 1;
    const totalFees = resolvedData.reduce((sum, item) => sum + Number(item.fees || 0), 0);
    const totalPrevious = resolvedData.reduce((sum, item) => sum + Number(item.previous || 0), 0);
    const changePercent = totalPrevious
      ? ((totalFees - totalPrevious) / totalPrevious * 100).toFixed(1)
      : "0.0";
    const averageDaily = Math.round(totalFees / safeCount);
    const highestDay = resolvedData.length
      ? Math.max(...resolvedData.map((item) => Number(item.fees || 0)))
      : 0;

    return { totalFees, changePercent, averageDaily, highestDay };
  }, [resolvedData]);

  return (
    <div className={`chart-container line-chart${embedded ? " embedded" : ""}`}>
      {!embedded && (
        <div className="chart-header">
          <div className="chart-title">
            <h3>Fees Payment Trend</h3>
            <div className="chart-subtitle">
              <span className="total-amount">{formatMoney(stats.totalFees)}</span>
              <span className={`change-percent ${stats.changePercent >= 0 ? "positive" : "negative"}`}>
                {stats.changePercent >= 0 ? "+" : ""}{stats.changePercent}%
              </span>
              <span className="time-period">vs previous period</span>
            </div>
          </div>

          <div className="chart-controls">
            <ChartExport chartId={chartId} chartType="line" data={resolvedData} />

            <div className="toggle-group">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={showPrevious}
                  onChange={(event) => setShowPrevious(event.target.checked)}
                />
                <span className="toggle-slider"></span>
                <span className="toggle-label">Previous</span>
              </label>

              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={showTarget}
                  onChange={(event) => setShowTarget(event.target.checked)}
                />
                <span className="toggle-slider"></span>
                <span className="toggle-label">Target</span>
              </label>
            </div>

            {typeof onRefresh === "function" && (
              <button className="btn btn-sm btn-outline" onClick={onRefresh}>
                Refresh
              </button>
            )}
          </div>
        </div>
      )}

      <div className="chart-visualization line-chart-visualization">
        {!hasData ? (
          <div className="bar-empty">No trend data available for this chart.</div>
        ) : (
          <div className="line-chart-scroll">
            <div className="line-chart-canvas" id={chartId} style={{ "--line-chart-min-width": `${chartMinWidth}px` }}>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={resolvedData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--colport-border-soft)" />
                  <XAxis
                    dataKey={hasTimeAxis ? "time" : "date"}
                    stroke="var(--colport-muted)"
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="var(--colport-muted)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `GHS ${(Number(value || 0) / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value) => [formatMoney(value), "Amount"]}
                    labelFormatter={(label, items) => {
                      if (items[0]?.payload?.fullDate) return items[0].payload.fullDate;
                      return hasTimeAxis ? `Time: ${label}` : `Date: ${label}`;
                    }}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--colport-border)",
                      fontSize: "12px"
                    }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} />

                  <Area
                    type="monotone"
                    dataKey="fees"
                    name="Current Period"
                    stroke="var(--chart-blue)"
                    fill="var(--chart-blue)"
                    fillOpacity={0.1}
                    strokeWidth={2}
                    activeDot={{ r: 6 }}
                  />

                  {showPrevious && (
                    <Area
                      type="monotone"
                      dataKey="previous"
                      name="Previous Period"
                      stroke="var(--chart-slate)"
                      fill="var(--chart-slate)"
                      fillOpacity={0.05}
                      strokeWidth={1.5}
                      strokeDasharray="5 5"
                    />
                  )}

                  {showTarget && (
                    <Line
                      type="monotone"
                      dataKey="target"
                      name="Target"
                      stroke="var(--chart-green)"
                      strokeWidth={2}
                      strokeDasharray="3 3"
                      dot={false}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
