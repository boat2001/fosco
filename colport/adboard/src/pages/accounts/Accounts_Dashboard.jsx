import { Helmet } from "react-helmet";
import { useEffect, useMemo, useState } from "react";
import {
  PiMoney,
  PiUsers,
  PiWarningCircle,
  PiChartLine,
  PiCheckCircle,
  PiClock,
  PiArrowsClockwise
} from "react-icons/pi";
import StatCard from "../../components/ui/StatCard";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import LineChart from "../../components/charts/LineChart";
import BarChart from "../../components/charts/BarChart";
import "./Accounts_Dashboard.css";
import "../../components/charts/chart.css";
import { api, safeRequest } from "../../lib/api";
import {
  buildCategoryBreakdown,
  buildDateWindow,
  buildLineSeries
} from "../../lib/financial-analytics";
import { DEMO_STUDENTS } from "../../lib/demo-data";

const KPI_DEFINITIONS = [
  {
    id: "total_fees_paid",
    label: "Total Fees Paid",
    format: "currency",
    icon: <PiMoney />,
    aliases: [
      "total fees paid",
      "fees paid",
      "total fees",
      "fees collected",
      "payments success amount",
      "payments amount",
      "amount paid"
    ]
  },
  {
    id: "fees_fully_paid",
    label: "Fees Fully Paid",
    format: "currency",
    icon: <PiCheckCircle />,
    aliases: [
      "fees fully paid",
      "fully paid fees",
      "fees paid fully",
      "full payment fees",
      "full payment amount"
    ]
  },
  {
    id: "fees_more_than_half",
    label: "Fees More Than Half",
    format: "currency",
    icon: <PiChartLine />,
    aliases: [
      "fees more than half",
      "more than half fees",
      "fees above half",
      "half paid fees amount",
      "partial fees above half"
    ]
  },
  {
    id: "fees_initiated",
    label: "Fees Initiated",
    format: "currency",
    icon: <PiClock />,
    aliases: [
      "fees initiated",
      "initiated fees",
      "started payment amount",
      "payment initiated amount"
    ]
  },
  {
    id: "total_students",
    label: "Total Students",
    format: "number",
    icon: <PiUsers />,
    aliases: [
      "total students",
      "active students",
      "students",
      "student count"
    ]
  },
  {
    id: "students_fully_paid",
    label: "Students Fully Paid",
    format: "number",
    icon: <PiCheckCircle />,
    aliases: [
      "students fully paid",
      "fully paid students",
      "fully paid",
      "students paid fully"
    ]
  },
  {
    id: "students_more_than_half",
    label: "Students More Than Half",
    format: "number",
    icon: <PiChartLine />,
    aliases: [
      "students more than half",
      "more than half students",
      "more than half",
      "students above half",
      "half paid students"
    ]
  },
  {
    id: "students_initiated_payment",
    label: "Students Initiated Payment",
    format: "number",
    icon: <PiClock />,
    aliases: [
      "students initiated payment",
      "initiated payment students",
      "initiated payment",
      "students initiated",
      "initiated"
    ]
  },
  {
    id: "fees_paid_momo",
    label: "Fees Paid With MoMo",
    format: "currency",
    icon: <PiMoney />,
    aliases: [
      "fees paid with momo",
      "momo fees paid",
      "mobile money fees paid",
      "momo payments amount",
      "mobile money amount"
    ]
  },
  {
    id: "fees_paid_bank",
    label: "Fees Paid With Bank",
    format: "currency",
    icon: <PiMoney />,
    aliases: [
      "fees paid with bank",
      "bank fees paid",
      "bank transfer amount",
      "bank payments amount"
    ]
  },
  {
    id: "total_debt",
    label: "Total Debt",
    format: "currency",
    icon: <PiWarningCircle />,
    aliases: [
      "total debt",
      "debt",
      "outstanding debt",
      "outstanding balance",
      "fees outstanding",
      "arrears"
    ]
  },
  {
    id: "total_no_payment",
    label: "Total No Payment",
    format: "currency",
    icon: <PiWarningCircle />,
    aliases: [
      "total no payment",
      "no payment total",
      "total unpaid amount",
      "unpaid total",
      "no payment debt"
    ]
  },
  {
    id: "students_no_payments",
    label: "Students No Payments",
    format: "number",
    icon: <PiWarningCircle />,
    aliases: [
      "students no payments",
      "students no payment",
      "no payment students",
      "no payment",
      "students unpaid",
      "unpaid students"
    ]
  }
];

const CARD_KPI_OPTIONS = [
  ["total_fees_paid", "fees_fully_paid", "fees_more_than_half", "fees_initiated"],
  ["total_students", "students_fully_paid", "students_more_than_half", "students_initiated_payment"],
  ["fees_paid_momo", "fees_paid_bank"],
  ["total_debt", "total_no_payment", "students_no_payments"]
];

const DEFAULT_KPI_SELECTION = [
  "total_fees_paid",
  "total_students",
  "fees_paid_momo",
  "total_debt"
];

const normalizeMetricKey = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const toMetricNumber = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[^0-9.-]/g, "");
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};

const collectMetricMap = (overview) => {
  const metricMap = new Map();

  const pushEntry = (key, value) => {
    const normalizedKey = normalizeMetricKey(key);
    if (!normalizedKey) return;
    const numericValue = toMetricNumber(value);
    if (numericValue === null) return;
    metricMap.set(normalizedKey, numericValue);
  };

  const pushObject = (obj) => {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
    Object.entries(obj).forEach(([key, value]) => pushEntry(key, value));
  };

  pushObject(overview);
  pushObject(overview?.metrics);
  pushObject(overview?.stats);
  pushObject(overview?.summary);
  pushObject(overview?.totals);

  const list = Array.isArray(overview?.kpis) ? overview.kpis : [];
  list.forEach((item) => {
    if (!item || typeof item !== "object") return;
    const label = item.label || item.name || item.metric || item.key;
    const value = item.value ?? item.amount ?? item.count;
    pushEntry(label, value);
  });

  return metricMap;
};

const readByAliases = (metricMap, aliases) => {
  for (const alias of aliases) {
    const normalized = normalizeMetricKey(alias);
    if (metricMap.has(normalized)) return metricMap.get(normalized);
  }
  return null;
};

const extractMetricValues = (overview) => {
  const metricMap = collectMetricMap(overview);

  const values = {};
  KPI_DEFINITIONS.forEach((metric) => {
    values[metric.id] = readByAliases(metricMap, metric.aliases);
  });

  const totalStudents = Number(values.total_students || 0);
  const fullyPaid = Number(values.students_fully_paid || 0);
  const moreThanHalf = Number(values.students_more_than_half || 0);
  const initiated = Number(values.students_initiated_payment || 0);

  if (values.students_no_payments == null && totalStudents > 0) {
    values.students_no_payments = Math.max(0, totalStudents - (fullyPaid + moreThanHalf + initiated));
  }

  return KPI_DEFINITIONS.reduce((acc, metric) => {
    acc[metric.id] = Number(values[metric.id] || 0);
    return acc;
  }, {});
};

const formatMetricValue = (value, format) => {
  const safeValue = Number.isFinite(Number(value)) ? Number(value) : 0;
  if (format === "currency") {
    return `GHS ${Math.round(safeValue).toLocaleString()}`;
  }
  return Math.round(safeValue).toLocaleString();
};

const hasMetricContent = (values = {}) =>
  Object.values(values).some((value) => Number(value) > 0);

const hasLineContent = (rows = []) =>
  Array.isArray(rows) && rows.some((row) => Number(row?.fees || 0) > 0);

const hasBarContent = (rows = []) =>
  Array.isArray(rows) &&
  rows.some(
    (row) =>
      Number(row?.total || 0) > 0 ||
      Number(row?.fullyPaid || 0) > 0 ||
      Number(row?.moreThanHalf || 0) > 0 ||
      Number(row?.initiated || 0) > 0 ||
      Number(row?.noPayment || 0) > 0
  );

const buildBarBreakdownBundle = ({
  students,
  payments,
  feeItems,
  startDate,
  endDate
}) => {
  const categories = ["level", "gender", "hall"];
  return categories.flatMap((primaryCategory) =>
    buildCategoryBreakdown({
      students,
      payments,
      feeItems,
      primaryCategory,
      secondaryCategory: "all",
      startDate,
      endDate
    })
  );
};

const DEMO_FEE_ITEMS = [
  { id: "demo-fee-1", amount: 3200, status: "active" },
  { id: "demo-fee-2", amount: 650, status: "active" },
  { id: "demo-fee-3", amount: 450, status: "active" }
];


const sumActiveFeeItems = (items) =>
  (Array.isArray(items) ? items : []).reduce((sum, item) => {
    if (String(item?.status || "active").toLowerCase() !== "active") return sum;
    return sum + Number(item?.amount || 0);
  }, 0);

const splitDemoAmount = (total, parts) => {
  const safeTotal = Math.round(Number(total) || 0);
  const normalizedParts = Math.max(1, Number(parts) || 1);
  const weightsByParts = {
    1: [1],
    2: [0.56, 0.44],
    3: [0.45, 0.33, 0.22]
  };
  const weights = weightsByParts[normalizedParts] || weightsByParts[3];
  let remainder = safeTotal;

  return weights.map((weight, index) => {
    if (index === weights.length - 1) return remainder;
    const value = Math.round(safeTotal * weight);
    remainder -= value;
    return value;
  });
};

const classifyDemoBand = (paidAmount, expectedTotal) => {
  const paid = Number(paidAmount || 0);
  const expected = Number(expectedTotal || 0);

  if (paid <= 0) return "noPayment";
  if (expected <= 0) return "initiated";

  const ratio = paid / expected;
  if (ratio >= 1) return "fullyPaid";
  if (ratio > 0.5) return "moreThanHalf";
  return "initiated";
};

const createDemoPayments = () => {
  const expectedTotal = sumActiveFeeItems(DEMO_FEE_ITEMS);
  const baseDate = new Date();
  const payments = [];

  DEMO_STUDENTS.forEach((student, index) => {
    const profileIndex = index % 12;
    let totalPaid = 0;
    let installments = 0;

    if (profileIndex === 0 || profileIndex === 7) {
      totalPaid = 0;
      installments = 0;
    } else if (profileIndex === 1 || profileIndex === 8 || profileIndex === 10) {
      totalPaid = Math.round(expectedTotal * (0.24 + (index % 3) * 0.06));
      installments = 1;
    } else if (profileIndex === 2 || profileIndex === 5 || profileIndex === 9) {
      totalPaid = Math.round(expectedTotal * (0.66 + (index % 4) * 0.05));
      installments = 2;
    } else {
      totalPaid = Math.round(expectedTotal * (1.02 + (index % 5) * 0.04));
      installments = 3;
    }

    if (installments === 0) return;

    splitDemoAmount(totalPaid, installments).forEach((amount, paymentIndex) => {
      const date = new Date(baseDate);
      const daysAgo = (index * 2 + paymentIndex * 3) % 30;
      date.setDate(baseDate.getDate() - daysAgo);
      date.setHours(8 + ((index + paymentIndex) % 9), (index * 7 + paymentIndex * 11) % 60, 0, 0);

      payments.push({
        id: `demo-payment-${index + 1}-${paymentIndex + 1}`,
        studentId: student.id,
        amount,
        channel: (index + paymentIndex) % 3 === 0 ? "bank" : "momo",
        status: "completed",
        createdAt: date.toISOString()
      });
    });
  });

  return payments.sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt));
};

const buildDemoMetricValues = (students, payments, feeItems) => {
  const expectedTotal = sumActiveFeeItems(feeItems);
  const paidByStudent = new Map();
  let feesPaidMomo = 0;
  let feesPaidBank = 0;

  payments.forEach((payment) => {
    const studentId = payment?.studentId;
    const amount = Number(payment?.amount || 0);
    if (!studentId || amount <= 0) return;

    paidByStudent.set(studentId, (paidByStudent.get(studentId) || 0) + amount);

    if (String(payment?.channel || "").toLowerCase() === "bank") {
      feesPaidBank += amount;
    } else {
      feesPaidMomo += amount;
    }
  });

  const totals = {
    total_fees_paid: Math.round(feesPaidMomo + feesPaidBank),
    fees_fully_paid: 0,
    fees_more_than_half: 0,
    fees_initiated: 0,
    total_students: students.length,
    students_fully_paid: 0,
    students_more_than_half: 0,
    students_initiated_payment: 0,
    fees_paid_momo: Math.round(feesPaidMomo),
    fees_paid_bank: Math.round(feesPaidBank),
    total_debt: 0,
    total_no_payment: 0,
    students_no_payments: 0
  };

  students.forEach((student) => {
    const paidAmount = Math.round(paidByStudent.get(student.id) || 0);
    const band = classifyDemoBand(paidAmount, expectedTotal);
    const outstanding = Math.max(expectedTotal - paidAmount, 0);

    totals.total_debt += outstanding;

    if (band === "fullyPaid") {
      totals.students_fully_paid += 1;
      totals.fees_fully_paid += paidAmount;
      return;
    }

    if (band === "moreThanHalf") {
      totals.students_more_than_half += 1;
      totals.fees_more_than_half += paidAmount;
      return;
    }

    if (band === "initiated") {
      totals.students_initiated_payment += 1;
      totals.fees_initiated += paidAmount;
      return;
    }

    totals.students_no_payments += 1;
    totals.total_no_payment += expectedTotal;
  });

  return Object.fromEntries(
    Object.entries(totals).map(([key, value]) => [key, Math.round(value)])
  );
};

const DEMO_PAYMENTS = createDemoPayments();
const DEMO_METRIC_VALUES = buildDemoMetricValues(
  DEMO_STUDENTS,
  DEMO_PAYMENTS,
  DEMO_FEE_ITEMS
);
const DEMO_LINE_SERIES = buildLineSeries(DEMO_PAYMENTS, { range: "month" });
const DEMO_BAR_BREAKDOWN = (() => {
  const { start, end } = buildDateWindow("month");
  return buildBarBreakdownBundle({
    students: DEMO_STUDENTS,
    payments: DEMO_PAYMENTS,
    feeItems: DEMO_FEE_ITEMS,
    startDate: start,
    endDate: end
  });
})();

export default function Accounts_Dashboard() {
  const [metricValues, setMetricValues] = useState(() =>
    extractMetricValues({})
  );
  const [lineChartData, setLineChartData] = useState([]);
  const [barChartData, setBarChartData] = useState([]);
  const [selectedKpis, setSelectedKpis] = useState(DEFAULT_KPI_SELECTION);
  const [isLoading, setIsLoading] = useState({
    stats: false,
    lineChart: false,
    barChart: false
  });
  const [errors, setErrors] = useState({
    stats: null,
    lineChart: null,
    barChart: null
  });
  const [openMenuSlot, setOpenMenuSlot] = useState(null);

  useEffect(() => {
    const handleOutsideInteraction = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest(".kpi-swap-menu")) {
        setOpenMenuSlot(null);
      }
    };

    const handleEscapeClose = (event) => {
      if (event.key === "Escape") {
        setOpenMenuSlot(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideInteraction);
    document.addEventListener("touchstart", handleOutsideInteraction);
    document.addEventListener("keydown", handleEscapeClose);

    return () => {
      document.removeEventListener("mousedown", handleOutsideInteraction);
      document.removeEventListener("touchstart", handleOutsideInteraction);
      document.removeEventListener("keydown", handleEscapeClose);
    };
  }, []);

  useEffect(() => {
    const fetchOverview = async () => {
      setIsLoading((prev) => ({ ...prev, stats: true, lineChart: true, barChart: true }));
      setErrors((prev) => ({ ...prev, stats: null, lineChart: null, barChart: null }));

      const [overviewRes, paymentsRes, studentsRes, feeItemsRes] = await Promise.all([
        safeRequest(() => api.get("/analytics/overview")),
        safeRequest(() => api.get("/payments")),
        safeRequest(() => api.get("/students")),
        safeRequest(() => api.get("/fees/items"))
      ]);

      const liveMetrics = overviewRes.data ? extractMetricValues(overviewRes.data) : {};
      const liveLineSeries = paymentsRes.data
        ? buildLineSeries(paymentsRes.data, { range: "month" })
        : [];

      const { start, end } = buildDateWindow("month");
      const liveBarChart = buildBarBreakdownBundle({
        students: studentsRes.data,
        payments: paymentsRes.data || [],
        feeItems: feeItemsRes.data,
        startDate: start,
        endDate: end
      });

      const shouldUseLiveData =
        hasMetricContent(liveMetrics) &&
        hasLineContent(liveLineSeries) &&
        hasBarContent(liveBarChart);

      if (shouldUseLiveData) {
        setMetricValues(liveMetrics);
        setLineChartData(liveLineSeries);
        setBarChartData(liveBarChart);
      } else {
        setMetricValues(DEMO_METRIC_VALUES);
        setLineChartData(DEMO_LINE_SERIES);
        setBarChartData(DEMO_BAR_BREAKDOWN);
      }

      setIsLoading((prev) => ({ ...prev, stats: false, lineChart: false, barChart: false }));
    };

    fetchOverview();
  }, []);

  const cards = useMemo(
    () =>
      selectedKpis.map((metricId, index) => {
        const allowedIds = CARD_KPI_OPTIONS[index] || [];
        const fallbackMetricId = allowedIds[0] || metricId;
        const resolvedMetricId = allowedIds.includes(metricId) ? metricId : fallbackMetricId;
        const metric = KPI_DEFINITIONS.find((item) => item.id === resolvedMetricId) || KPI_DEFINITIONS[0];
        const value = metricValues[metric.id] ?? 0;
        const options = allowedIds
          .map((id) => KPI_DEFINITIONS.find((item) => item.id === id))
          .filter(Boolean);

        return {
          slot: index,
          id: metric.id,
          label: metric.label,
          icon: metric.icon,
          value: formatMetricValue(value, metric.format),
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

  const lineChartContent = isLoading.lineChart ? (
    <div className="chart-loading">
      <div className="loading-spinner"></div>
      <span>Loading chart data...</span>
    </div>
  ) : errors.lineChart ? (
    <div className="chart-error">
      <span className="error-icon"><PiWarningCircle /></span>
      <span>Error loading chart: {errors.lineChart}</span>
      <button className="btn btn-sm" onClick={() => window.location.reload()}>
        Retry
      </button>
    </div>
  ) : (
    <LineChart data={lineChartData} />
  );

  const barChartContent = isLoading.barChart ? (
    <div className="chart-loading">
      <div className="loading-spinner"></div>
      <span>Loading chart data...</span>
    </div>
  ) : errors.barChart ? (
    <div className="chart-error">
      <span className="error-icon"><PiWarningCircle /></span>
      <span>Error loading chart: {errors.barChart}</span>
      <button className="btn btn-sm" onClick={() => window.location.reload()}>
        Retry
      </button>
    </div>
  ) : (
    <BarChart data={barChartData} />
  );

  return (
    <main className="adboard-dashboard">
      <Helmet><title>Dashboard | Accounts Office | Adboard</title></Helmet>

      <div className="container accounts-dashboard">
        <PageHeader
          title="Dashboard"
          subtitle="Visuals on how fees payments are going"
        />

        <section className="dashboard-section">
          <div className="cards total">
            {isLoading.stats ? (
              [0, 1, 2, 3].map((item) => (
                <div key={item} className="stat-card skeleton-card">
                  <Skeleton style={{ width: "60%", height: 12 }} />
                  <Skeleton style={{ width: "40%", height: 18, marginTop: 10 }} />
                </div>
              ))
            ) : errors.stats ? (
              <EmptyState
                icon={<PiWarningCircle />}
                title="Unable to load statistics"
                message={errors.stats}
              />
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
                        onClick={(event) => {
                          event.stopPropagation();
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

        <section className="dashboard-section">
          <div className="chart-row">
            {lineChartContent}
          </div>

          <div className="chart-row">
            {barChartContent}
          </div>
        </section>
      </div>
    </main>
  );
}
