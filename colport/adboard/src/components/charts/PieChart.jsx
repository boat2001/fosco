import { useEffect, useMemo, useState } from "react";
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Sector
} from "recharts";
import ChartExport from "./ChartExport";
import "./chart.css";

const COLORS = [
  "var(--chart-blue)",
  "var(--chart-green)",
  "var(--chart-amber)",
  "var(--chart-purple)",
  "var(--chart-red)",
  "var(--chart-rose)",
  "var(--chart-slate)"
];

const formatCurrency = (value) => `GHS ${Number(value || 0).toLocaleString()}`;
const parseAmount = (value) => Number(String(value || "").replace(/[^0-9.-]+/g, "")) || 0;

const RADIAN = Math.PI / 180;
const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      fontSize={12}
      fontWeight="600"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export default function PieChart({ data, chartId = "pie-chart", embedded = false }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const resolvedData = useMemo(
    () =>
      (Array.isArray(data) ? data : []).map((item, index) => ({
        name: item.name || item.label || `Item ${index + 1}`,
        value: Number(item.value || 0),
        color: item.color || COLORS[index % COLORS.length],
        amount:
          item.amount ||
          (item.valueAmount !== undefined ? formatCurrency(item.valueAmount) : formatCurrency(item.value || 0))
      })),
    [data]
  );

  useEffect(() => {
    if (activeIndex < resolvedData.length) return;
    setActiveIndex(0);
  }, [activeIndex, resolvedData]);

  const total = useMemo(
    () => resolvedData.reduce((sum, item) => sum + Number(item.value || 0), 0),
    [resolvedData]
  );

  const totalAmount = useMemo(
    () => resolvedData.reduce((sum, item) => sum + parseAmount(item.amount), 0),
    [resolvedData]
  );

  const activeItem = resolvedData[activeIndex] || null;

  return (
    <div className={`chart-container pie-chart${embedded ? " embedded" : ""}`}>
      {!embedded && (
        <div className="chart-header">
          <div className="chart-title">
            <h3>Student Payment Distribution</h3>
            <div className="chart-subtitle">
              <span className="total-count">{total} Students</span>
              <span className="total-amount">{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <div className="chart-controls">
            <ChartExport chartId={chartId} chartType="pie" data={resolvedData} />
          </div>
        </div>
      )}

      <div className="chart-content">
        <div className="pie-visualization">
          <div className="pie-container" id={chartId}>
            {resolvedData.length === 0 ? (
              <div className="bar-empty">No distribution data available for this chart.</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie
                    activeIndex={activeIndex}
                    activeShape={({ cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill }) => (
                      <Sector
                        cx={cx}
                        cy={cy}
                        innerRadius={innerRadius}
                        outerRadius={outerRadius + 10}
                        startAngle={startAngle}
                        endAngle={endAngle}
                        fill={fill}
                      />
                    )}
                    data={resolvedData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={renderCustomizedLabel}
                    outerRadius={80}
                    dataKey="value"
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                  >
                    {resolvedData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name, props) => [
                      `${value} students (${total > 0 ? ((value / total) * 100).toFixed(1) : "0.0"}%)`,
                      props.payload.amount,
                      name
                    ]}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--colport-border)",
                      fontSize: "12px"
                    }}
                  />
                </RechartsPieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="pie-details">
          <div className="details-header">
            <h4>Breakdown Details</h4>
            <div className="details-total">
              <span className="total-label">Total:</span>
              <span className="total-value">{total} students</span>
            </div>
          </div>

          <div className="details-list">
            {resolvedData.map((item, index) => (
              <div
                key={`${item.name}-${index}`}
                className={`detail-item ${activeIndex === index ? "highlighted" : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(0)}
              >
                <div className="detail-color" style={{ backgroundColor: item.color }}></div>
                <div className="detail-info">
                  <div className="detail-name">{item.name}</div>
                  <div className="detail-stats">
                    <span className="detail-value">{item.value} students</span>
                    <span className="detail-percent">
                      ({total > 0 ? ((item.value / total) * 100).toFixed(1) : "0.0"}%)
                    </span>
                  </div>
                  <div className="detail-amount">{item.amount}</div>
                </div>
                <div className="detail-bar">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${total > 0 ? (item.value / total) * 100 : 0}%`,
                      backgroundColor: item.color
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          {activeItem && (
            <div className="active-item-details">
              <div className="active-header">
                <div className="active-color" style={{ backgroundColor: activeItem.color }}></div>
                <div className="active-name">{activeItem.name}</div>
              </div>
              <div className="active-stats">
                <div className="active-stat">
                  <span className="stat-label">Students:</span>
                  <span className="stat-value">{activeItem.value}</span>
                </div>
                <div className="active-stat">
                  <span className="stat-label">Percentage:</span>
                  <span className="stat-value">
                    {total > 0 ? ((activeItem.value / total) * 100).toFixed(1) : "0.0"}%
                  </span>
                </div>
                <div className="active-stat">
                  <span className="stat-label">Amount:</span>
                  <span className="stat-value">{activeItem.amount}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
