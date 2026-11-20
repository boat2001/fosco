import { Helmet } from "react-helmet";
import { useEffect, useMemo, useState } from "react";
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
  PieChart as RechartsPieChart,
  Pie,
  AreaChart,
  Area,
  SunburstChart
} from "recharts";
import {
  PiUsers,
  PiUsersThree,
  PiWarningCircle,
  PiArrowsClockwise,
  PiGraduationCap,
  PiBriefcase,
  PiChalkboard,
  PiCalendar,
  PiProhibit,
  PiUserMinus,
  PiArrowSquareOut,
  PiUserCheck,
  PiUserSwitch
} from "react-icons/pi";
import StatCard from "../../components/ui/StatCard";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "./Registry_Dashboard.css";
import "../../components/charts/chart.css";
import { api, safeRequest } from "../../lib/api";
import {
  DEMO_STUDENTS,
  DEMO_STAFF,
  DEMO_INTAKE_BY_YEAR,
  DEMO_GRADUATES_BY_YEAR,
  DEMO_STAFF_SUNBURST
} from "../../lib/demo-data";

// ─── KPI definitions ────────────────────────────────────────────────────────

const KPI_DEFINITIONS = [
  { id: "total_students",      label: "Total Students",  format: "number", icon: <PiUsersThree /> },
  { id: "admitted_students",   label: "Admitted",        format: "number", icon: <PiUserCheck /> },
  { id: "continuing_students", label: "Continuing",      format: "number", icon: <PiUserSwitch /> },
  { id: "total_staff",         label: "Total Staff",     format: "number", icon: <PiUsers /> },
  { id: "academic_staff",      label: "Academic",        format: "number", icon: <PiChalkboard /> },
  { id: "administrative_staff",label: "Administrative",  format: "number", icon: <PiBriefcase /> },
  { id: "domestic_staff",      label: "Domestic",        format: "number", icon: <PiUsers /> },
  { id: "total_graduated",     label: "Total Graduated", format: "number", icon: <PiGraduationCap /> },
  { id: "graduated_this_year", label: "This Year",       format: "number", icon: <PiCalendar /> },
  { id: "graduated_last_year", label: "Last Year",       format: "number", icon: <PiCalendar /> },
  { id: "graduated_two_years", label: "Last Two Years",  format: "number", icon: <PiCalendar /> },
  { id: "total_inactive",      label: "Total Inactive",  format: "number", icon: <PiWarningCircle /> },
  { id: "suspended",           label: "Suspended",       format: "number", icon: <PiProhibit /> },
  { id: "dropped",             label: "Dropped",         format: "number", icon: <PiUserMinus /> },
  { id: "transferred",         label: "Transferred",     format: "number", icon: <PiArrowSquareOut /> }
];

const CARD_KPI_OPTIONS = [
  ["total_students",  "admitted_students",   "continuing_students"],
  ["total_staff",     "academic_staff",      "administrative_staff", "domestic_staff"],
  ["total_graduated", "graduated_this_year", "graduated_last_year",  "graduated_two_years"],
  ["total_inactive",  "suspended",           "dropped",              "transferred"]
];

const DEFAULT_KPI_SELECTION = [
  "total_students",
  "total_staff",
  "total_graduated",
  "total_inactive"
];

// ─── Demo data (derived from shared source so all modules stay in sync) ──────

// ─── Data extraction helpers ─────────────────────────────────────────────────

const statusOf = (s) => String(s?.status || s?.admissionStatus || "").toLowerCase();
const staffTypeOf = (m) => String(m?.type || m?.category || m?.staffType || "").toLowerCase();

const STAFF_CATEGORIES = [
  { name: "Academic",       types: ["academic", "teaching", "lecturer", "professor"], color: "var(--chart-blue)" },
  { name: "Administrative", types: ["administrative", "admin"],                        color: "var(--chart-green)" },
  { name: "Domestic",       types: ["domestic", "support", "maintenance"],             color: "var(--chart-amber)" }
];

const extractMetricValues = (students, staff) => {
  const s = Array.isArray(students) ? students : [];
  const m = Array.isArray(staff)    ? staff    : [];

  const admitted     = s.filter((x) => ["admitted", "new", "freshman"].includes(statusOf(x))).length;
  const graduated    = s.filter((x) => statusOf(x) === "graduated");
  const suspended    = s.filter((x) => statusOf(x) === "suspended").length;
  const dropped      = s.filter((x) => ["dropped", "withdrawn"].includes(statusOf(x))).length;
  const transferred  = s.filter((x) => statusOf(x) === "transferred").length;
  const totalInactive = suspended + dropped + transferred;
  const continuing   = Math.max(0, s.length - admitted - graduated.length - totalInactive);

  const yr = new Date().getFullYear();
  const gradYear = (x) => new Date(x?.graduatedAt || x?.updatedAt || 0).getFullYear();

  return {
    total_students:       s.length,
    admitted_students:    admitted,
    continuing_students:  continuing,
    total_staff:          m.length,
    academic_staff:       m.filter((x) => STAFF_CATEGORIES[0].types.includes(staffTypeOf(x))).length,
    administrative_staff: m.filter((x) => STAFF_CATEGORIES[1].types.includes(staffTypeOf(x))).length,
    domestic_staff:       m.filter((x) => STAFF_CATEGORIES[2].types.includes(staffTypeOf(x))).length,
    total_graduated:      graduated.length,
    graduated_this_year:  graduated.filter((x) => gradYear(x) === yr).length,
    graduated_last_year:  graduated.filter((x) => gradYear(x) === yr - 1).length,
    graduated_two_years:  graduated.filter((x) => gradYear(x) === yr - 2).length,
    total_inactive:       totalInactive,
    suspended,
    dropped,
    transferred
  };
};

const LEVEL_SLOTS = [
  { level: "Level 100", color: "var(--chart-blue)" },
  { level: "Level 200", color: "var(--chart-green)" },
  { level: "Level 300", color: "var(--chart-amber)" },
  { level: "Level 400", color: "var(--chart-purple)" }
];

const extractLevelData = (students) => {
  const s = Array.isArray(students) ? students : [];
  const map = {};
  s.forEach((x) => {
    const raw = String(x?.level || x?.yearGroup || x?.class || "").trim();
    if (!raw) return;
    let key = raw;
    if (/^\d+$/.test(raw))        key = `Level ${raw}`;
    else if (/^l\d+$/i.test(raw)) key = `Level ${raw.slice(1)}`;
    map[key] = (map[key] || 0) + 1;
  });
  const data = LEVEL_SLOTS.map(({ level, color }) => ({ level, count: map[level] || 0, color }));
  const total = data.reduce((s, r) => s + r.count, 0);
  return data.map((r) => ({
    ...r,
    pct: total > 0 ? ((r.count / total) * 100).toFixed(1) : "0.0"
  }));
};

const extractStaffChartData = (staff) => {
  const m = Array.isArray(staff) ? staff : [];
  // Always return all categories so legend is never incomplete; pie filters 0s at render
  return STAFF_CATEGORIES.map((cat) => ({
    name:  cat.name,
    value: m.filter((x) => cat.types.includes(staffTypeOf(x))).length,
    color: cat.color
  }));
};

const hasAnyData = (values) =>
  values != null && Object.values(values).some((v) => Number(v) > 0);

// Only use live registry metrics when the population is substantial AND carries
// real status-level breakdown — not just a handful of test accounts.
const isRichMetrics = (m) =>
  m != null &&
  m.total_students >= 10 &&
  (m.admitted_students > 0 || m.total_graduated > 0 || m.total_inactive > 0);

const formatCount = (v) => Math.round(Number(v) || 0).toLocaleString();

// ─── Year-series extraction ───────────────────────────────────────────────────

const buildYearSlots = () => {
  const cy = new Date().getFullYear();
  return Array.from({ length: 10 }, (_, i) => String(cy - 9 + i));
};

const extractIntakeByYear = (students) => {
  const s = Array.isArray(students) ? students : [];
  const map = {};
  s.forEach((x) => {
    const yr = new Date(x?.admissionDate || x?.createdAt || 0).getFullYear();
    if (yr > 2000) map[yr] = (map[yr] || 0) + 1;
  });
  return buildYearSlots().map((year) => ({ year, count: map[Number(year)] || 0 }));
};

const extractGraduatesByYear = (students) => {
  const s = Array.isArray(students) ? students : [];
  const map = {};
  s.filter((x) => String(x?.status || "").toLowerCase() === "graduated")
    .forEach((x) => {
      const yr = new Date(x?.graduatedAt || x?.updatedAt || 0).getFullYear();
      if (yr > 2000) map[yr] = (map[yr] || 0) + 1;
    });
  return buildYearSlots().map((year) => ({ year, count: map[Number(year)] || 0 }));
};

const hasYearSpread = (series) =>
  Array.isArray(series) && series.filter((r) => r.count > 0).length >= 3;

// ─── Student breakdown helpers ────────────────────────────────────────────────

const BREAKDOWN_COLORS = [
  "#1e88e5", "#2e7d32", "#ff9800", "#9c27b0",
  "#e53935", "#00897b", "#f4511e", "#039be5"
];

const extractBreakdown = (students, field) => {
  const s = Array.isArray(students) ? students : [];
  const map = {};
  s.forEach((x) => {
    const key = String(x?.[field] || "").trim();
    if (!key) return;
    map[key] = (map[key] || 0) + 1;
  });
  return Object.entries(map)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .map((item, i) => ({
      ...item,
      color: field === "gender"
        ? (item.name === "Male" ? "#1e88e5" : "#e91e63")
        : BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length]
    }));
};

// ─── Computed demo data (always consistent with Accounts and other modules) ──

const DEMO_METRIC_VALUES    = extractMetricValues(DEMO_STUDENTS, DEMO_STAFF);
const DEMO_LEVEL_DATA       = extractLevelData(DEMO_STUDENTS);
const DEMO_STAFF_CHART_DATA = extractStaffChartData(DEMO_STAFF);
const DEMO_BREAKDOWN_DATA   = {
  department: extractBreakdown(DEMO_STUDENTS, "department"),
  hall:       extractBreakdown(DEMO_STUDENTS, "hall"),
  gender:     extractBreakdown(DEMO_STUDENTS, "gender")
};

// ─── Shared year-trend tooltip ───────────────────────────────────────────────

const YearTooltip = ({ active, payload, label, seriesLabel, color }) => {
  if (!active || !Array.isArray(payload) || payload.length === 0) return null;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-header">{label}</div>
      <div className="tooltip-item">
        <span className="tooltip-color" style={{ backgroundColor: color }}></span>
        <span className="tooltip-name">{seriesLabel}</span>
        <span className="tooltip-value">{formatCount(payload[0]?.value)}</span>
      </div>
    </div>
  );
};

// ─── Tooltips ────────────────────────────────────────────────────────────────

const BreakdownTooltip = ({ active, payload, label }) => {
  if (!active || !Array.isArray(payload) || payload.length === 0) return null;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-header">{label}</div>
      <div className="tooltip-item">
        <span className="tooltip-color" style={{ backgroundColor: payload[0]?.payload?.color }} />
        <span className="tooltip-name">Students</span>
        <span className="tooltip-value">{formatCount(payload[0]?.value)}</span>
      </div>
    </div>
  );
};

const LevelTooltip = ({ active, payload, label }) => {
  if (!active || !Array.isArray(payload) || payload.length === 0) return null;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-header">{label}</div>
      <div className="tooltip-item">
        <span className="tooltip-color" style={{ backgroundColor: "var(--chart-blue)" }}></span>
        <span className="tooltip-name">Students</span>
        <span className="tooltip-value">{formatCount(payload[0]?.value)}</span>
      </div>
    </div>
  );
};

// ─── Pie legend right-panel ───────────────────────────────────────────────────

const StaffPieLegend = ({ data, total }) => (
  <div className="reg-pie-legend">
    {data.map((item) => {
      const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : "0.0";
      return (
        <div key={item.name} className="reg-pie-legend-item">
          <span className="reg-pie-legend-dot" style={{ backgroundColor: item.color }}></span>
          <span className="reg-pie-legend-name">{item.name}</span>
          <span className="reg-pie-legend-count">{formatCount(item.value)}</span>
          <span className="reg-pie-legend-pct">{pct}%</span>
          <div className="reg-pie-legend-bar">
            <div
              className="reg-pie-legend-fill"
              style={{ width: `${total > 0 ? (item.value / total) * 100 : 0}%`, backgroundColor: item.color }}
            />
          </div>
        </div>
      );
    })}
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────

export default function Registry_Dashboard() {
  const [metricValues,    setMetricValues]    = useState(DEMO_METRIC_VALUES);
  const [levelData,       setLevelData]       = useState(DEMO_LEVEL_DATA);
  const [staffChartData,  setStaffChartData]  = useState(DEMO_STAFF_CHART_DATA);
  const [intakeByYear,    setIntakeByYear]    = useState(DEMO_INTAKE_BY_YEAR);
  const [graduatesByYear, setGraduatesByYear] = useState(DEMO_GRADUATES_BY_YEAR);
  const [breakdownData,   setBreakdownData]   = useState(DEMO_BREAKDOWN_DATA);
  const [studentView,     setStudentView]     = useState("department");
  const [selectedKpis,    setSelectedKpis]    = useState(DEFAULT_KPI_SELECTION);
  const [isLoading,       setIsLoading]       = useState(false);
  const [error,           setError]           = useState(null);
  const [openMenuSlot,    setOpenMenuSlot]    = useState(null);

  // Close KPI swap menu on outside click / Escape
  useEffect(() => {
    const handleOutside = (e) => {
      if (!(e.target instanceof Element)) return;
      if (!e.target.closest(".kpi-swap-menu")) setOpenMenuSlot(null);
    };
    const handleEscape = (e) => { if (e.key === "Escape") setOpenMenuSlot(null); };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Fetch live data
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      const [studentsRes, staffRes] = await Promise.all([
        safeRequest(() => api.get("/students")),
        safeRequest(() => api.get("/staff"))
      ]);

      const liveMetrics    = extractMetricValues(studentsRes.data, staffRes.data);
      const liveLevelData  = extractLevelData(studentsRes.data);
      const liveStaffChart = extractStaffChartData(staffRes.data);

      const liveIntake    = extractIntakeByYear(studentsRes.data);
      const liveGraduates = extractGraduatesByYear(studentsRes.data);
      const liveBreakdown = {
        department: extractBreakdown(studentsRes.data, "department"),
        hall:       extractBreakdown(studentsRes.data, "hall"),
        gender:     extractBreakdown(studentsRes.data, "gender")
      };

      if (isRichMetrics(liveMetrics)) {
        setMetricValues(liveMetrics);
        if (liveLevelData.filter((r) => r.count > 0).length >= 2) setLevelData(liveLevelData);
        if (liveStaffChart.filter((r) => r.value > 0).length >= 2) setStaffChartData(liveStaffChart);
        if (hasYearSpread(liveIntake))    setIntakeByYear(liveIntake);
        if (hasYearSpread(liveGraduates)) setGraduatesByYear(liveGraduates);
        if (liveBreakdown.department.length >= 2) setBreakdownData(liveBreakdown);
      }

      setError(studentsRes.error || staffRes.error || null);
      setIsLoading(false);
    };
    loadData();
  }, []);

  // Build card configs
  const cards = useMemo(
    () =>
      selectedKpis.map((metricId, index) => {
        const allowedIds  = CARD_KPI_OPTIONS[index] || [];
        const resolvedId  = allowedIds.includes(metricId) ? metricId : allowedIds[0];
        const metric      = KPI_DEFINITIONS.find((m) => m.id === resolvedId) || KPI_DEFINITIONS[0];
        const options     = allowedIds
          .map((id) => KPI_DEFINITIONS.find((m) => m.id === id))
          .filter(Boolean);
        return {
          slot: index,
          id:    metric.id,
          label: metric.label,
          icon:  metric.icon,
          value: formatCount(metricValues[metric.id] ?? 0),
          options
        };
      }),
    [metricValues, selectedKpis]
  );

  const handleMetricSwap = (slotIndex, metricId) => {
    if (!metricId) return;
    setSelectedKpis((prev) => {
      const next = [...prev];
      const allowedIds = CARD_KPI_OPTIONS[slotIndex] || [];
      if (!allowedIds.includes(metricId)) return prev;
      next[slotIndex] = metricId;
      return next;
    });
  };

  // Chart derived values
  const levelTotal      = useMemo(() => levelData.reduce((s, r) => s + r.count, 0), [levelData]);
  const staffTotal      = useMemo(() => staffChartData.reduce((s, r) => s + r.value, 0), [staffChartData]);
  const levelMax        = useMemo(() => Math.max(...levelData.map((r) => r.count), 1), [levelData]);
  const staffPieSlices  = useMemo(() => staffChartData.filter((r) => r.value > 0), [staffChartData]);
  const activeBreakdown = useMemo(() => breakdownData[studentView] || [], [breakdownData, studentView]);

  return (
    <main className="adboard-dashboard">
      <Helmet><title>Dashboard | Registry | Adboard</title></Helmet>

      <div className="container registry-dashboard">
        <PageHeader
          title="Dashboard"
          subtitle="Overview of students, staff, graduations, and inactive records"
        />

        {/* ── Stat cards ── */}
        <section className="dashboard-section">
          <div className="cards total">
            {isLoading ? (
              [0, 1, 2, 3].map((i) => (
                <div key={i} className="stat-card skeleton-card">
                  <Skeleton style={{ width: "60%", height: 12 }} />
                  <Skeleton style={{ width: "40%", height: 18, marginTop: 10 }} />
                </div>
              ))
            ) : error && !hasAnyData(metricValues) ? (
              <EmptyState icon={<PiWarningCircle />} title="Unable to load statistics" message={error} />
            ) : (
              cards.map((card) => (
                <StatCard
                  key={`kpi-slot-${card.slot}`}
                  className={openMenuSlot === card.slot ? "kpi-menu-open" : ""}
                  title={card.label}
                  value={card.value}
                  icon={card.icon}
                  headerAction={
                    <div className={`kpi-swap-menu${openMenuSlot === card.slot ? " is-open" : ""}`}>
                      <button
                        type="button"
                        className="kpi-swap-trigger"
                        aria-haspopup="menu"
                        aria-expanded={openMenuSlot === card.slot}
                        aria-controls={`kpi-swap-options-${card.slot}`}
                        aria-label={`Change KPI for card ${card.slot + 1}`}
                        title="Change metric"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuSlot((prev) => (prev === card.slot ? null : card.slot));
                        }}
                      >
                        <PiArrowsClockwise />
                      </button>
                      {openMenuSlot === card.slot ? (
                        <div
                          id={`kpi-swap-options-${card.slot}`}
                          className="kpi-swap-options"
                          role="menu"
                          aria-label="KPI options"
                        >
                          {card.options.map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              className={`kpi-swap-option${option.id === card.id ? " is-active" : ""}`}
                              onClick={() => {
                                handleMetricSwap(card.slot, option.id);
                                setOpenMenuSlot(null);
                              }}
                            >
                              <span className="kpi-swap-option-icon">{option.icon}</span>
                              <span className="kpi-swap-option-text">{option.label}</span>
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  }
                />
              ))
            )}
          </div>
        </section>

        {/* ── Charts ── */}
        <section className="dashboard-section reg-charts-row">

          {/* Chart 1: Student population by level (horizontal bar) */}
          <div className="chart-container reg-chart-card">
            <div className="chart-header">
              <div className="chart-title">
                <h3>Student Population by Level</h3>
                <div className="chart-subtitle">{formatCount(levelTotal)} total students across all levels</div>
              </div>
            </div>

            {isLoading ? (
              <div className="reg-chart-skeleton">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="reg-chart-skeleton-row">
                    <Skeleton style={{ width: 64, height: 12 }} />
                    <Skeleton style={{ flex: 1, height: 46, borderRadius: 6 }} />
                  </div>
                ))}
              </div>
            ) : levelData.length === 0 ? (
              <EmptyState icon={<PiUsersThree />} title="No level data" message="Student level records will appear here." />
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <RechartsBarChart
                  layout="vertical"
                  data={levelData}
                  margin={{ top: 6, right: 56, left: 0, bottom: 6 }}
                  barCategoryGap="12%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--colport-border-soft)" horizontal={false} />
                  <YAxis
                    dataKey="level"
                    type="category"
                    width={76}
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    tick={{ fill: "var(--colport-heading)", fontWeight: 600 }}
                  />
                  <XAxis
                    type="number"
                    domain={[0, Math.ceil(levelMax * 1.15)]}
                    tickLine={false}
                    axisLine={false}
                    fontSize={10}
                    tick={{ fill: "var(--colport-muted)" }}
                    allowDecimals={false}
                  />
                  <Tooltip content={<LevelTooltip />} cursor={{ fill: "rgba(15,23,42,0.04)" }} />
                  <Bar dataKey="count" name="Students" maxBarSize={50} radius={[0, 6, 6, 0]}>
                    {levelData.map((entry, i) => (
                      <Cell key={`level-cell-${i}`} fill={entry.color} />
                    ))}
                    <LabelList
                      dataKey="pct"
                      content={({ x, y, width, height, value }) => {
                        if (!value || Number(width) < 48) return null;
                        return (
                          <text
                            x={Number(x) + Number(width) - 10}
                            y={Number(y) + Number(height) / 2}
                            textAnchor="end"
                            dominantBaseline="central"
                            fontSize={11}
                            fontWeight={600}
                            fill="rgba(255,255,255,0.92)"
                          >
                            {value}%
                          </text>
                        );
                      }}
                    />
                    <LabelList
                      dataKey="count"
                      position="right"
                      formatter={formatCount}
                      fontSize={11}
                      fontWeight={600}
                      fill="var(--colport-heading)"
                    />
                  </Bar>
                </RechartsBarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Chart 2: Staff by category (pie + legend) */}
          <div className="chart-container reg-chart-card">
            <div className="chart-header">
              <div className="chart-title">
                <h3>Staff Distribution</h3>
                <div className="chart-subtitle">{formatCount(staffTotal)} total staff by category</div>
              </div>
            </div>

            {isLoading ? (
              <div className="reg-pie-loading">
                <Skeleton style={{ width: 160, height: 160, borderRadius: "50%" }} />
                <div className="reg-pie-loading-legend">
                  {[0, 1, 2].map((i) => <Skeleton key={i} style={{ width: "100%", height: 14, marginBottom: 10 }} />)}
                </div>
              </div>
            ) : staffPieSlices.length === 0 ? (
              <EmptyState icon={<PiUsers />} title="No staff data" message="Staff category records will appear here." />
            ) : (
              <div className="reg-pie-layout">
                <div className="reg-pie-visual">
                  <ResponsiveContainer width="100%" height={220}>
                    <RechartsPieChart>
                      <Pie
                        data={staffPieSlices}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={88}
                        paddingAngle={3}
                        minAngle={3}
                        stroke="var(--colport-surface)"
                        strokeWidth={2}
                      >
                        {staffPieSlices.map((entry, i) => (
                          <Cell key={`staff-cell-${i}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => [
                          `${formatCount(value)} (${staffTotal > 0 ? ((value / staffTotal) * 100).toFixed(1) : 0}%)`,
                          name
                        ]}
                        contentStyle={{ borderRadius: 8, border: "1px solid var(--colport-border)", fontSize: 12 }}
                      />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                  <div className="reg-pie-center">
                    <span className="reg-pie-center-value">{formatCount(staffTotal)}</span>
                    <span className="reg-pie-center-label">Staff</span>
                  </div>
                </div>

                <StaffPieLegend data={staffChartData} total={staffTotal} />
              </div>
            )}
          </div>

        </section>

        {/* ── Year-trend line charts ── */}
        <section className="dashboard-section reg-charts-row">

          {/* Chart 3: Student intake per year */}
          <div className="chart-container reg-chart-card">
            <div className="chart-header">
              <div className="chart-title">
                <h3>Student Intake by Year</h3>
                <div className="chart-subtitle">New admissions over the last 10 years</div>
              </div>
            </div>

            {isLoading ? (
              <Skeleton style={{ width: "100%", height: 220, borderRadius: 6 }} />
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart
                  data={intakeByYear}
                  margin={{ top: 10, right: 24, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="intakeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="var(--chart-blue)" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="var(--chart-blue)" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--colport-border-soft)" vertical={false} />
                  <XAxis
                    dataKey="year"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    tick={{ fill: "var(--colport-muted)" }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    allowDecimals={false}
                    width={32}
                    tick={{ fill: "var(--colport-muted)" }}
                  />
                  <Tooltip
                    content={
                      <YearTooltip
                        seriesLabel="Admitted"
                        color="var(--chart-blue)"
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Admitted"
                    stroke="var(--chart-blue)"
                    strokeWidth={2.5}
                    fill="url(#intakeGradient)"
                    dot={{ r: 4, fill: "var(--chart-blue)", strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: "var(--chart-blue)", strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Chart 4: Graduates per year */}
          <div className="chart-container reg-chart-card">
            <div className="chart-header">
              <div className="chart-title">
                <h3>Graduates by Year</h3>
                <div className="chart-subtitle">Students who completed their programme over the last 10 years</div>
              </div>
            </div>

            {isLoading ? (
              <Skeleton style={{ width: "100%", height: 220, borderRadius: 6 }} />
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart
                  data={graduatesByYear}
                  margin={{ top: 10, right: 24, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="graduatesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="var(--chart-green)" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="var(--chart-green)" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--colport-border-soft)" vertical={false} />
                  <XAxis
                    dataKey="year"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    tick={{ fill: "var(--colport-muted)" }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    allowDecimals={false}
                    width={32}
                    tick={{ fill: "var(--colport-muted)" }}
                  />
                  <Tooltip
                    content={
                      <YearTooltip
                        seriesLabel="Graduates"
                        color="var(--chart-green)"
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Graduates"
                    stroke="var(--chart-green)"
                    strokeWidth={2.5}
                    fill="url(#graduatesGradient)"
                    dot={{ r: 4, fill: "var(--chart-green)", strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: "var(--chart-green)", strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

        </section>

        {/* ── Breakdown & Org charts ── */}
        <section className="dashboard-section reg-charts-row">

          {/* Chart 5: Student breakdown by department / hall / gender */}
          <div className="chart-container reg-chart-card">
            <div className="chart-header">
              <div className="chart-title">
                <h3>Student Breakdown</h3>
                <div className="chart-subtitle">
                  {studentView === "department" && "Students per department"}
                  {studentView === "hall"       && "Students per residential hall"}
                  {studentView === "gender"     && "Students by gender"}
                </div>
              </div>
              <div className="reg-tab-bar">
                {[
                  { key: "department", label: "Department" },
                  { key: "hall",       label: "Hall" },
                  { key: "gender",     label: "Gender" }
                ].map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    className={`reg-tab-btn${studentView === key ? " is-active" : ""}`}
                    onClick={() => setStudentView(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <Skeleton style={{ width: "100%", height: 240, borderRadius: 6 }} />
            ) : activeBreakdown.length === 0 ? (
              <EmptyState icon={<PiUsersThree />} title="No breakdown data" message="Student breakdown will appear here." />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <RechartsBarChart
                  data={activeBreakdown}
                  margin={{ top: 12, right: 16, left: 0, bottom: studentView === "gender" ? 8 : 56 }}
                  barCategoryGap="20%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--colport-border-soft)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    fontSize={10}
                    interval={0}
                    tick={studentView === "gender"
                      ? { fill: "var(--colport-muted)" }
                      : { angle: -35, textAnchor: "end", fill: "var(--colport-muted)" }
                    }
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={10}
                    allowDecimals={false}
                    width={28}
                    tick={{ fill: "var(--colport-muted)" }}
                  />
                  <Tooltip content={<BreakdownTooltip />} cursor={{ fill: "rgba(15,23,42,0.04)" }} />
                  <Bar dataKey="count" name="Students" maxBarSize={52} radius={[6, 6, 0, 0]}>
                    {activeBreakdown.map((entry, i) => (
                      <Cell key={`bd-cell-${i}`} fill={entry.color} />
                    ))}
                    <LabelList
                      dataKey="count"
                      position="top"
                      formatter={formatCount}
                      fontSize={11}
                      fontWeight={600}
                      fill="var(--colport-heading)"
                    />
                  </Bar>
                </RechartsBarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Chart 6: Staff organisation (sunburst hierarchy) */}
          <div className="chart-container reg-chart-card">
            <div className="chart-header">
              <div className="chart-title">
                <h3>Staff Organisation</h3>
                <div className="chart-subtitle">
                  Hierarchy by office, department, and role — {formatCount(staffTotal)} staff total
                </div>
              </div>
            </div>

            {isLoading ? (
              <Skeleton style={{ width: "100%", height: 280, borderRadius: 6 }} />
            ) : (
              <div className="reg-sunburst-wrap">
                <div className="reg-sunburst-chart">
                  <SunburstChart
                    width={260}
                    height={260}
                    data={DEMO_STAFF_SUNBURST}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={28}
                    fill="#94a3b8"
                    stroke="#fff"
                    textOptions={{ fontSize: 0 }}
                  >
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0];
                        const name = item?.name ?? item?.payload?.name ?? "";
                        const val  = item?.value ?? item?.payload?.value ?? 0;
                        if (!name) return null;
                        return (
                          <div className="custom-tooltip">
                            <div className="tooltip-header">{name}</div>
                            <div className="tooltip-item">
                              <span className="tooltip-name">Staff</span>
                              <span className="tooltip-value">{formatCount(val)}</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                  </SunburstChart>
                </div>

                <div className="reg-sunburst-legend">
                  {DEMO_STAFF_SUNBURST.children.map((cat) => (
                    <div key={cat.name} className="reg-sunburst-legend-item">
                      <span className="reg-sunburst-legend-dot" style={{ backgroundColor: cat.fill }} />
                      <span className="reg-sunburst-legend-name">{cat.name}</span>
                      <span className="reg-sunburst-legend-count">{formatCount(cat.value)}</span>
                      <div className="reg-sunburst-legend-children">
                        {cat.children.map((sub) => (
                          <span key={sub.name} className="reg-sunburst-legend-sub">
                            {sub.name} ({sub.value})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

        </section>
      </div>
    </main>
  );
}
