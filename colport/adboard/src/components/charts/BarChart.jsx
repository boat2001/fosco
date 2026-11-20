import { useEffect, useMemo, useState } from 'react';
import {
  BarChart as RechartsBarChart,
  PieChart as RechartsPieChart,
  Bar,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  LabelList,
  ReferenceLine
} from 'recharts';
import ChartExport from './ChartExport';
import './chart.css';

const METRICS = [
  { id: 'fullyPaid', label: 'Fully Paid', color: 'var(--chart-green)' },
  { id: 'moreThanHalf', label: 'More Than Half', color: 'var(--chart-amber)' },
  { id: 'initiated', label: 'Initiated', color: 'var(--chart-purple)' },
  { id: 'noPayment', label: 'No Payment', color: 'var(--chart-red)' }
];

const METRIC_ORDER = new Map(METRICS.map((metric, index) => [metric.id, index]));
const STACKED_DISPLAY_METRICS = METRICS;
const STACKED_BAR_METRICS = [...METRICS].reverse();

const PIE_CATEGORY_COLORS = [
  'var(--chart-blue)',
  'var(--chart-green)',
  'var(--chart-amber)',
  'var(--chart-purple)',
  'var(--chart-red)',
  'var(--chart-rose)',
  'var(--chart-slate)'
];

const STACKED_GROUPS = [
  { id: 'level', label: 'Level' },
  { id: 'gender', label: 'Gender' },
  { id: 'hall', label: 'Hall' }
];

const HALL_ORDER = ['Aboabo', 'Essah', 'Obiri', 'Quayson'];

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatCount = (value) => toNumber(value).toLocaleString();

const shortCategory = (value) => {
  const label = String(value || '');
  return label.length > 14 ? `${label.slice(0, 14)}...` : label;
};

const renderPieLabel = ({ name, percent }) => {
  const share = Number(percent) * 100;
  if (!Number.isFinite(share) || share < 4) return '';
  return `${shortCategory(name)} (${share.toFixed(0)}%)`;
};

const compactCategoryLabel = (value, groupId) => {
  const label = String(value || '').trim();
  if (!label) return label;

  if (groupId === 'level') {
    return label.replace(/^level\s*/i, '').trim();
  }

  if (groupId === 'hall') {
    return label.replace(/\s*hall$/i, '').trim();
  }

  return label;
};

const getLevelRank = (category) => {
  const text = String(category || '');
  const match = text.match(/level\s*(\d+)/i);
  if (!match) return null;
  const rank = Number(match[1]);
  return Number.isFinite(rank) ? rank : null;
};

const isGenderCategory = (category) => /^(male|female)$/i.test(String(category || '').trim());

const isHallCategory = (category) => /hall/i.test(String(category || ''));

const normalizeRow = (item, index = 0) => {
  const fullyPaid = toNumber(item.fullyPaid);
  const moreThanHalf = toNumber(item.moreThanHalf);
  const initiated = toNumber(item.initiated);
  const noPayment = toNumber(item.noPayment);
  const calculatedTotal = fullyPaid + moreThanHalf + initiated + noPayment;

  return {
    category: item.category || item.name || `Category ${index + 1}`,
    fullyPaid,
    moreThanHalf,
    initiated,
    noPayment,
    total: toNumber(item.total) || calculatedTotal,
    _index: index
  };
};

const sortRowsForGroup = (rows, groupId) => {
  return [...rows]
    .sort((a, b) => {
      if (groupId === 'level') {
        const aRank = getLevelRank(a.category);
        const bRank = getLevelRank(b.category);
        if (aRank !== null && bRank !== null) return aRank - bRank;
      }

      if (groupId === 'hall') {
        const aHall = HALL_ORDER.indexOf(a.category);
        const bHall = HALL_ORDER.indexOf(b.category);
        if (aHall !== -1 && bHall !== -1) return aHall - bHall;
        if (aHall !== -1) return -1;
        if (bHall !== -1) return 1;
      }

      if (groupId === 'gender') {
        const order = { Male: 0, Female: 1 };
        const aOrder = order[a.category] ?? 99;
        const bOrder = order[b.category] ?? 99;
        if (aOrder !== bOrder) return aOrder - bOrder;
      }

      return a._index - b._index;
    })
    .map((item) => {
      const next = { ...item };
      delete next._index;
      return next;
    });
};

const buildBundleFromArray = (items) => {
  const rows = items.map((item, index) => normalizeRow(item, index));

  const bundle = {
    level: [],
    gender: [],
    hall: []
  };

  rows.forEach((row) => {
    if (getLevelRank(row.category) !== null) {
      bundle.level.push(row);
      return;
    }

    if (isGenderCategory(row.category)) {
      bundle.gender.push(row);
      return;
    }

    if (isHallCategory(row.category)) {
      bundle.hall.push(row);
      return;
    }

    // Fallback so chart still renders even if category labels are custom.
    bundle.level.push(row);
  });

  return {
    level: sortRowsForGroup(bundle.level, 'level'),
    gender: sortRowsForGroup(bundle.gender, 'gender'),
    hall: sortRowsForGroup(bundle.hall, 'hall')
  };
};

const CustomTooltip = ({
  active,
  payload,
  label,
  viewMode,
  selectedMetricLabel,
  categoryFormatter
}) => {
  if (!active || !Array.isArray(payload) || payload.length === 0) {
    return null;
  }

  if (viewMode === 'stacked') {
    const sortedPayload = [...payload].sort((left, right) => {
      const leftRank = METRIC_ORDER.get(String(left?.dataKey || '')) ?? 999;
      const rightRank = METRIC_ORDER.get(String(right?.dataKey || '')) ?? 999;
      return leftRank - rightRank;
    });
    const total = sortedPayload.reduce((sum, item) => sum + toNumber(item.value), 0);

    return (
      <div className="custom-tooltip">
        <div className="tooltip-header">{categoryFormatter ? categoryFormatter(label) : label}</div>
        <div className="tooltip-total">Total: {formatCount(total)}</div>
        {sortedPayload.map((item, index) => {
          const value = toNumber(item.value);
          const share = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
          return (
            <div key={`${item.name}-${index}`} className="tooltip-item">
              <span className="tooltip-color" style={{ backgroundColor: item.color }}></span>
              <span className="tooltip-name">{item.name}</span>
              <span className="tooltip-value">{formatCount(value)} ({share}%)</span>
            </div>
          );
        })}
      </div>
    );
  }

  const point = payload[0];
  const value = toNumber(point.value);
  const total = toNumber(point.payload?.total);
  const share = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="custom-tooltip">
      <div className="tooltip-header">{categoryFormatter ? categoryFormatter(label) : label}</div>
      <div className="tooltip-item">
        <span className="tooltip-color" style={{ backgroundColor: point.color }}></span>
        <span className="tooltip-name">{selectedMetricLabel}</span>
        <span className="tooltip-value">{formatCount(value)}</span>
      </div>
      <div className="tooltip-meta">Share of category total: {share}%</div>
    </div>
  );
};

const MetricLegend = ({ metrics = METRICS }) => (
  <div className="chart-legend metric-legend" aria-label="Chart legend">
    {metrics.map((metric) => (
      <div key={`legend-${metric.id}`} className="legend-item">
        <span
          className="legend-color metric"
          style={{ backgroundColor: metric.color }}
        ></span>
        <span>{metric.label}</span>
      </div>
    ))}
  </div>
);

export default function BarChart({ data, chartId = 'bar-chart', embedded = false, onRefresh }) {
  const [selectedMetric, setSelectedMetric] = useState('fullyPaid');
  const [viewMode, setViewMode] = useState('stacked');
  const [stackedGroup, setStackedGroup] = useState('level');
  const [pieSelectedMetric, setPieSelectedMetric] = useState('fullyPaid');
  const [pieStackedGroup, setPieStackedGroup] = useState('level');
  const [activeBar, setActiveBar] = useState(null);

  const resolvedBundle = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) {
      return { level: [], gender: [], hall: [] };
    }
    return buildBundleFromArray(data);
  }, [data]);

  const availableStackedGroups = useMemo(
    () => STACKED_GROUPS.filter((group) => (resolvedBundle[group.id] || []).length > 0),
    [resolvedBundle]
  );

  useEffect(() => {
    if (availableStackedGroups.length === 0) return;
    const exists = availableStackedGroups.some((group) => group.id === stackedGroup);
    if (!exists) {
      setStackedGroup(availableStackedGroups[0].id);
    }
  }, [availableStackedGroups, stackedGroup]);

  useEffect(() => {
    if (availableStackedGroups.length === 0) return;
    const exists = availableStackedGroups.some((group) => group.id === pieStackedGroup);
    if (!exists) {
      setPieStackedGroup(availableStackedGroups[0].id);
    }
  }, [availableStackedGroups, pieStackedGroup]);

  const activeRows = useMemo(() => {
    const nextRows = resolvedBundle[stackedGroup] || [];
    return Array.isArray(nextRows) ? nextRows : [];
  }, [resolvedBundle, stackedGroup]);

  const selectedMetricMeta = useMemo(
    () => METRICS.find((metric) => metric.id === selectedMetric) || METRICS[0],
    [selectedMetric]
  );

  const pieSelectedMetricMeta = useMemo(
    () => METRICS.find((metric) => metric.id === pieSelectedMetric) || METRICS[0],
    [pieSelectedMetric]
  );

  const barData = useMemo(() => {
    if (viewMode === 'stacked') {
      return activeRows.map((item) => ({
        ...item,
        displayCategory: compactCategoryLabel(item.category, stackedGroup)
      }));
    }

    return activeRows.map((item) => ({
      displayCategory: compactCategoryLabel(item.category, stackedGroup),
      value: toNumber(item[selectedMetric]),
      total: item.total
    }));
  }, [activeRows, selectedMetric, stackedGroup, viewMode]);

  const refreshData = () => {
    if (typeof onRefresh === 'function') onRefresh();
  };

  const totalStudents = useMemo(
    () => activeRows.reduce((sum, item) => sum + toNumber(item.total), 0),
    [activeRows]
  );

  const groupedAverage = useMemo(() => {
    if (activeRows.length === 0) return 0;
    const sum = activeRows.reduce((acc, item) => acc + toNumber(item[selectedMetric]), 0);
    return Math.round(sum / activeRows.length);
  }, [activeRows, selectedMetric]);

  const stackedGroupLabel = useMemo(
    () => STACKED_GROUPS.find((group) => group.id === stackedGroup)?.label || 'Category',
    [stackedGroup]
  );

  const hasData = activeRows.length > 0;

  const pieActiveRows = useMemo(() => {
    const nextRows = resolvedBundle[pieStackedGroup] || [];
    return Array.isArray(nextRows) ? nextRows : [];
  }, [pieStackedGroup, resolvedBundle]);

  const pieData = useMemo(() => {
    return pieActiveRows
      .map((row, index) => ({
        id: `${pieStackedGroup}-${index}`,
        name: compactCategoryLabel(row.category, pieStackedGroup),
        value: toNumber(row[pieSelectedMetric]),
        color: PIE_CATEGORY_COLORS[index % PIE_CATEGORY_COLORS.length]
      }))
      .filter((item) => item.value > 0);
  }, [pieActiveRows, pieSelectedMetric, pieStackedGroup]);

  const pieTotal = useMemo(
    () => pieData.reduce((sum, item) => sum + toNumber(item.value), 0),
    [pieData]
  );

  const pieStackedGroupLabel = useMemo(
    () => STACKED_GROUPS.find((group) => group.id === pieStackedGroup)?.label || 'Category',
    [pieStackedGroup]
  );

  const pieTitle = `${pieSelectedMetricMeta.label} Distribution`;

  const pieSubtitle = `Share by ${pieStackedGroupLabel.toLowerCase()} for ${pieSelectedMetricMeta.label.toLowerCase()}`;

  return (
    <>
      <div className={`chart-container bar-chart${embedded ? ' embedded' : ''}`}>
      {!embedded && (
        <div className="chart-header">
          <div className="chart-title">
            <h3>Payment Analysis by Category</h3>
            <div className="chart-subtitle">
              {formatCount(totalStudents)} students across {activeRows.length} {stackedGroupLabel.toLowerCase()} categories
            </div>
          </div>

          <div className="chart-controls">
            <ChartExport chartId={chartId} chartType="bar" data={activeRows} />

            <div className="view-toggle">
              <button
                className={`view-btn ${viewMode === 'stacked' ? 'active' : ''}`}
                onClick={() => setViewMode('stacked')}
                type="button"
              >
                Stacked
              </button>
              <button
                className={`view-btn ${viewMode === 'grouped' ? 'active' : ''}`}
                onClick={() => setViewMode('grouped')}
                type="button"
              >
                Grouped
              </button>
            </div>

            {typeof onRefresh === 'function' && (
              <button className="btn btn-sm btn-outline" onClick={refreshData} type="button">
                Refresh
              </button>
            )}
          </div>
        </div>
      )}

      {embedded && (
        <div className="bar-inline-controls">
          <div className="view-toggle">
            <button
              className={`view-btn ${viewMode === 'stacked' ? 'active' : ''}`}
              onClick={() => setViewMode('stacked')}
              type="button"
            >
              Stacked
            </button>
            <button
              className={`view-btn ${viewMode === 'grouped' ? 'active' : ''}`}
              onClick={() => setViewMode('grouped')}
              type="button"
            >
              Grouped
            </button>
          </div>
        </div>
      )}

      {viewMode === 'stacked' && availableStackedGroups.length > 0 && (
        <div className="stacked-breakdown">
          <span className="stacked-breakdown-label">Breakdown:</span>
          <div className="stacked-breakdown-buttons">
            {availableStackedGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                className={`stacked-breakdown-btn ${stackedGroup === group.id ? 'active' : ''}`}
                onClick={() => setStackedGroup(group.id)}
              >
                {group.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'grouped' && (
        <div className="bar-analysis-controls">
          {availableStackedGroups.length > 0 && (
            <div className="bar-analysis-section">
              <span className="stacked-breakdown-label">Breakdown:</span>
              <div className="stacked-breakdown-buttons">
                {availableStackedGroups.map((group) => (
                  <button
                    key={`grouped-breakdown-${group.id}`}
                    type="button"
                    className={`stacked-breakdown-btn ${stackedGroup === group.id ? 'active' : ''}`}
                    onClick={() => setStackedGroup(group.id)}
                  >
                    {group.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {availableStackedGroups.length > 0 && <div className="bar-analysis-divider" aria-hidden="true"></div>}

          <div className="bar-analysis-section metric-selector">
            <span className="metric-helper">Single Metric:</span>
            <div className="metric-buttons">
              {METRICS.map((metric) => (
                <button
                  key={metric.id}
                  className={`metric-btn ${selectedMetric === metric.id ? 'active' : ''}`}
                  onClick={() => setSelectedMetric(metric.id)}
                  style={{ '--metric-color': metric.color }}
                  type="button"
                >
                  <span className="metric-color" style={{ backgroundColor: metric.color }}></span>
                  {metric.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="bar-visualization" id={chartId}>
        {!hasData ? (
          <div className="bar-empty">No category data available for this chart.</div>
        ) : (
          <ResponsiveContainer width="100%" height={embedded ? 300 : 340}>
            <RechartsBarChart
              data={barData}
              margin={{ top: 16, right: 52, left: 0, bottom: 12 }}
              barGap={5}
              barCategoryGap={8}
              onMouseMove={(state) => {
                if (typeof state?.activeTooltipIndex === 'number') {
                  setActiveBar(state.activeTooltipIndex);
                }
              }}
              onMouseLeave={() => setActiveBar(null)}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--colport-border-soft)" vertical={false} />
              <XAxis
                dataKey="displayCategory"
                stroke="var(--colport-muted)"
                tickLine={false}
                axisLine={false}
                fontSize={11}
                minTickGap={16}
                tickFormatter={shortCategory}
              />
              <YAxis
                stroke="var(--colport-muted)"
                tickLine={false}
                axisLine={false}
                fontSize={11}
                allowDecimals={false}
                width={52}
                tickFormatter={(value) => formatCount(value)}
              />
              <Tooltip
                cursor={{ fill: 'rgba(15, 23, 42, 0.05)' }}
                content={
                  <CustomTooltip
                    viewMode={viewMode}
                    selectedMetricLabel={selectedMetricMeta.label}
                    categoryFormatter={(value) => compactCategoryLabel(value, stackedGroup)}
                  />
                }
              />

              {viewMode === 'stacked' && (
                <Legend
                  verticalAlign="top"
                  height={30}
                  content={<MetricLegend metrics={STACKED_DISPLAY_METRICS} />}
                />
              )}

              {viewMode === 'stacked' ? (
                <>
                  {STACKED_BAR_METRICS.map((metric, index) => (
                    <Bar
                      key={`stacked-bar-${metric.id}`}
                      dataKey={metric.id}
                      stackId="stack"
                      fill={metric.color}
                      name={metric.label}
                      maxBarSize={68}
                      radius={index === STACKED_BAR_METRICS.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    />
                  ))}
                </>
              ) : (
                <>
                  <ReferenceLine
                    y={groupedAverage}
                    stroke="var(--colport-muted)"
                    strokeDasharray="4 4"
                    label={{
                      value: `Avg ${formatCount(groupedAverage)}`,
                      fill: 'var(--colport-muted)',
                      position: 'insideTopRight',
                      fontSize: 10
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill={selectedMetricMeta.color}
                    name={selectedMetricMeta.label}
                    maxBarSize={68}
                    radius={[6, 6, 0, 0]}
                  >
                    <LabelList
                      dataKey="value"
                      position="top"
                      formatter={(value) => (toNumber(value) > 0 ? formatCount(value) : '')}
                      fontSize={10}
                      fill="var(--colport-muted)"
                    />
                    {barData.map((entry, index) => (
                      <Cell
                        key={`cell-${entry.displayCategory || index}-${index}`}
                        fill={selectedMetricMeta.color}
                        opacity={activeBar === index ? 0.8 : 1}
                      />
                    ))}
                  </Bar>
                </>
              )}
            </RechartsBarChart>
          </ResponsiveContainer>
        )}
      </div>

      </div>

      <div className={`chart-container bar-chart bar-chart-pie-panel${embedded ? ' embedded' : ''}`}>
        <div className="bar-pie-section">
        <div className="bar-pie-header">
          <div className="bar-pie-header-copy">
            <h4>{pieTitle}</h4>
            <p>{pieSubtitle}</p>
          </div>

          <div className="bar-pie-controls" aria-label="Pie chart controls">
            {availableStackedGroups.length > 0 && (
              <div className="stacked-breakdown">
                <span className="stacked-breakdown-label">Breakdown:</span>
                <div className="stacked-breakdown-buttons">
                  {availableStackedGroups.map((group) => (
                    <button
                      key={`pie-breakdown-${group.id}`}
                      type="button"
                      className={`stacked-breakdown-btn ${pieStackedGroup === group.id ? 'active' : ''}`}
                      onClick={() => setPieStackedGroup(group.id)}
                    >
                      {group.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {availableStackedGroups.length > 0 && <div className="bar-pie-controls-divider" aria-hidden="true"></div>}

            <div className="metric-buttons">
              {METRICS.map((metric) => (
                <button
                  key={`pie-metric-${metric.id}`}
                  className={`metric-btn ${pieSelectedMetric === metric.id ? 'active' : ''}`}
                  onClick={() => setPieSelectedMetric(metric.id)}
                  style={{ '--metric-color': metric.color }}
                  type="button"
                >
                  <span className="metric-color" style={{ backgroundColor: metric.color }}></span>
                  {metric.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {pieData.length === 0 ? (
          <div className="bar-empty">No pie data available for this selection.</div>
        ) : (
          <div className="bar-pie-layout">
            <div className="bar-pie-visual">
              <ResponsiveContainer width="100%" height={260}>
                <RechartsPieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={2}
                    minAngle={2}
                    labelLine={{ stroke: 'var(--colport-border)' }}
                    label={renderPieLabel}
                    stroke="var(--colport-surface)"
                    strokeWidth={2}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`pie-cell-${entry.id}-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCount(value)}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid var(--colport-border)',
                      fontSize: '12px'
                    }}
                  />
                </RechartsPieChart>
              </ResponsiveContainer>

              <div className="bar-pie-center">
                <div className="bar-pie-total">{formatCount(pieTotal)}</div>
                <div className="bar-pie-total-label">
                  {pieSelectedMetricMeta.label}
                </div>
              </div>
            </div>

            <div className="bar-pie-legend">
              {pieData.map((item) => {
                const share = pieTotal > 0 ? ((item.value / pieTotal) * 100).toFixed(1) : '0.0';
                return (
                  <div key={`pie-legend-${item.id}`} className="bar-pie-legend-item">
                    <span className="bar-pie-legend-color" style={{ backgroundColor: item.color }}></span>
                    <span className="bar-pie-legend-name">{item.name}</span>
                    <span className="bar-pie-legend-value">{formatCount(item.value)}</span>
                    <span className="bar-pie-legend-share">{share}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </div>
      </div>
    </>
  );
}
