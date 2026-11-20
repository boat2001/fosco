import { useState, useMemo, useEffect } from "react";
import { Helmet } from "react-helmet";
import {
  PiChartLine,
  PiChartBar,
  PiDownload,
  PiCalendar,
  PiArrowLeft,
  PiPrinter,
  PiFilePdf,
  PiFileCsv,
  PiUsers
} from "react-icons/pi";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import LineChart from "../../components/charts/LineChart";
import BarChart from "../../components/charts/BarChart";
import ChartFilters from "../../components/charts/ChartFilters";
import DateRangeSelector from "../../components/charts/DateRangeSelector";
import ChartExport from "../../components/charts/ChartExport";
import { api, safeRequest } from "../../lib/api";
import {
  buildCategoryBreakdown,
  buildDateWindow,
  buildLineSeries,
  summarizeAnalytics
} from "../../lib/financial-analytics";
import "./Analytics.css";

const formatCurrency = (value) => `GHS ${Number(value || 0).toLocaleString()}`;

const buildCsv = (lineChartData, barChartData, dateRange) => {
  const lineRows = [
    ["Fees Trend"],
    ["Label", "Amount", "Previous", "Target"],
    ...lineChartData.map((item) => [
      item.time || item.date || "",
      Number(item.fees || 0),
      Number(item.previous || 0),
      Number(item.target || 0)
    ]),
    []
  ];

  const barRows = [
    ["Category Breakdown"],
    ["Category", "Period", "Fully Paid", "More Than Half", "Initiated", "No Payment", "Total", "Amount Paid"],
    ...barChartData.map((item) => [
      item.category,
      dateRange,
      Number(item.fullyPaid || 0),
      Number(item.moreThanHalf || 0),
      Number(item.initiated || 0),
      Number(item.noPayment || 0),
      Number(item.total || 0),
      Number(item.amountPaid || 0)
    ])
  ];

  return [...lineRows, ...barRows]
    .map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
};

const downloadTextFile = (filename, content, mimeType = "text/plain;charset=utf-8;") => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export default function Analytics() {
  const [primaryCategory, setPrimaryCategory] = useState("all");
  const [secondaryCategory, setSecondaryCategory] = useState("all");
  const [dateRange, setDateRange] = useState("month");
  const [customDates, setCustomDates] = useState(null);
  const [showFilters, setShowFilters] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [feeItems, setFeeItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalyticsData = async () => {
      setIsLoading(true);
      setError("");

      const [studentsRes, paymentsRes, feeItemsRes] = await Promise.all([
        safeRequest(() => api.get("/students")),
        safeRequest(() => api.get("/payments")),
        safeRequest(() => api.get("/fees/items"))
      ]);

      if (studentsRes.data && paymentsRes.data && feeItemsRes.data) {
        setStudents(studentsRes.data);
        setPayments(paymentsRes.data);
        setFeeItems(feeItemsRes.data);
      } else {
        setError(studentsRes.error || paymentsRes.error || feeItemsRes.error || "Failed to load analytics data");
        setStudents([]);
        setPayments([]);
        setFeeItems([]);
      }

      setIsLoading(false);
    };

    loadAnalyticsData();
  }, []);

  const dateWindow = useMemo(
    () => buildDateWindow(dateRange, customDates),
    [dateRange, customDates]
  );

  const lineChartData = useMemo(
    () => buildLineSeries(payments, { range: dateRange, customDates }),
    [payments, dateRange, customDates]
  );

  const barChartData = useMemo(
    () =>
      buildCategoryBreakdown({
        students,
        payments,
        feeItems,
        primaryCategory,
        secondaryCategory,
        startDate: dateWindow.start,
        endDate: dateWindow.end
      }),
    [students, payments, feeItems, primaryCategory, secondaryCategory, dateWindow]
  );

  const stats = useMemo(() => summarizeAnalytics(lineChartData, barChartData), [lineChartData, barChartData]);

  const handleDateRangeChange = (range) => {
    setDateRange(range);
    if (range !== "custom") {
      setCustomDates(null);
    }
  };

  const handleCustomDateSelect = (dates) => {
    setCustomDates(dates);
    setDateRange("custom");
  };

  const handleApplyFilters = () => {
    // Filtering is reactive; this handler exists for component compatibility.
  };

  const handleExportAll = async (format) => {
    setIsExporting(true);
    try {
      if (format === "csv") {
        const csv = buildCsv(lineChartData, barChartData, dateRange);
        downloadTextFile("adboard-analytics.csv", csv, "text/csv;charset=utf-8;");
        return;
      }

      if (format === "pdf" || format === "print") {
        window.print();
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadTableCsv = () => {
    const header = ["Category", "Period", "Fully Paid", "More Than Half", "Initiated", "No Payment", "Total", "Amount Paid"];
    const rows = barChartData.map((item) => [
      item.category,
      dateRange,
      item.fullyPaid,
      item.moreThanHalf,
      item.initiated,
      item.noPayment,
      item.total,
      item.amountPaid || 0
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    downloadTextFile("adboard-analytics-table.csv", csv, "text/csv;charset=utf-8;");
  };

  return (
    <main className="analytics-page">
      <Helmet><title>Analytics | Accounts Office | Adboard</title></Helmet>

      <div className="container analytics-container">
        <PageHeader
          title={
            <div className="header-with-back">
              <Link to="/accounts/dashboard" className="back-link">
                <PiArrowLeft /> Dashboard
              </Link>
              <h1>Financial Analytics</h1>
            </div>
          }
          subtitle="Interactive charts and detailed financial analysis"
          actions={
            <div className="header-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setShowFilters(!showFilters)}
              >
                {showFilters ? "Hide Filters" : "Show Filters"}
              </button>
              <div className="export-dropdown">
                <button className="btn btn-primary" disabled={isExporting}>
                  <PiDownload /> Export All
                </button>
                <div className="export-options">
                  <button onClick={() => handleExportAll("pdf")}>
                    <PiFilePdf /> PDF Report
                  </button>
                  <button onClick={() => handleExportAll("csv")}>
                    <PiFileCsv /> CSV Data
                  </button>
                  <button onClick={() => handleExportAll("print")}>
                    <PiPrinter /> Print
                  </button>
                </div>
              </div>
            </div>
          }
        />

        {showFilters && (
          <div className="filters-panel">
            <div className="panel-header">
              <h3>Filters and Settings</h3>
              <button
                className="btn btn-sm btn-outline"
                onClick={() => {
                  setPrimaryCategory("all");
                  setSecondaryCategory("all");
                  setDateRange("month");
                  setCustomDates(null);
                }}
              >
                Reset All
              </button>
            </div>

            <div className="filters-grid">
              <div className="filter-section">
                <h4><PiCalendar /> Time Period</h4>
                <DateRangeSelector
                  selectedRange={dateRange}
                  onRangeChange={handleDateRangeChange}
                  onCustomDateSelect={handleCustomDateSelect}
                />
              </div>

              <div className="filter-section">
                <h4>Data Breakdown</h4>
                <ChartFilters
                  primaryCategory={primaryCategory}
                  secondaryCategory={secondaryCategory}
                  onPrimaryChange={setPrimaryCategory}
                  onSecondaryChange={setSecondaryCategory}
                  onApplyFilters={handleApplyFilters}
                />
              </div>

              <div className="filter-section">
                <h4>Overview</h4>
                <div className="quick-stats">
                  <div className="stat-item">
                    <div className="stat-icon">
                      <PiChartLine />
                    </div>
                    <div className="stat-info">
                      <div className="stat-value">{formatCurrency(stats.totalFees)}</div>
                      <div className="stat-label">Total Fees</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon">
                      <PiUsers />
                    </div>
                    <div className="stat-info">
                      <div className="stat-value">{stats.totalStudents}</div>
                      <div className="stat-label">Students</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon">
                      <PiChartBar />
                    </div>
                    <div className="stat-info">
                      <div className="stat-value">{formatCurrency(stats.averagePayment)}</div>
                      <div className="stat-label">Avg Payment</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {error ? (
          <EmptyState
            icon={<PiChartLine />}
            title="Unable to load analytics"
            message={error}
          />
        ) : isLoading ? (
          <div className="chart-card full-width">
            <div className="chart-header">
              <div className="chart-title">
                <h3>Loading analytics...</h3>
              </div>
            </div>
          </div>
        ) : (
          <div className="charts-grid">
            <div className="chart-card full-width">
              <div className="chart-header">
                <div className="chart-title">
                  <h3><PiChartLine /> Fees Collection Trend</h3>
                  <div className="chart-subtitle">
                    {dateRange === "custom" && customDates
                      ? `${new Date(customDates.start).toLocaleDateString("en-GH")} - ${new Date(customDates.end).toLocaleDateString("en-GH")}`
                      : `${dateRange.charAt(0).toUpperCase() + dateRange.slice(1)} View`}
                  </div>
                </div>
                <div className="chart-actions">
                  <ChartExport chartId="analytics-line-chart" chartType="line" data={lineChartData} />
                </div>
              </div>
              <LineChart
                data={lineChartData}
                dateRange={dateRange}
                customDates={customDates}
                chartId="analytics-line-chart"
                embedded
              />
            </div>

            <div className="chart-card full-width">
              <div className="chart-header">
                <div className="chart-title">
                  <h3><PiChartBar /> Category Analysis</h3>
                  <div className="chart-subtitle">
                    {secondaryCategory === "all"
                      ? "All Payment Levels"
                      : secondaryCategory.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())}
                  </div>
                </div>
                <div className="chart-actions">
                  <ChartExport chartId="analytics-bar-chart" chartType="bar" data={barChartData} />
                </div>
              </div>
              <BarChart
                data={barChartData}
                primaryCategory={primaryCategory}
                secondaryCategory={secondaryCategory}
                chartId="analytics-bar-chart"
                embedded
              />
            </div>

            <div className="chart-card full-width">
              <div className="chart-header">
                <div className="chart-title">
                  <h3>Detailed Data</h3>
                  <div className="chart-subtitle">
                    Raw data for current filters
                  </div>
                </div>
                <button className="btn btn-sm btn-outline" onClick={handleDownloadTableCsv}>
                  <PiDownload /> Download CSV
                </button>
              </div>
              <div className="data-table">
                <DataTable barData={barChartData} dateRange={dateRange} />
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

const DataTable = ({ barData, dateRange }) => {
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th>Period</th>
            <th>Fully Paid</th>
            <th>More Than Half</th>
            <th>Initiated</th>
            <th>No Payment</th>
            <th>Total</th>
            <th>Amount Paid</th>
          </tr>
        </thead>
        <tbody>
          {barData.map((item) => (
            <tr key={`${item.category}-${dateRange}`}>
              <td>{item.category}</td>
              <td>{dateRange.charAt(0).toUpperCase() + dateRange.slice(1)}</td>
              <td className="number">{item.fullyPaid}</td>
              <td className="number">{item.moreThanHalf}</td>
              <td className="number">{item.initiated}</td>
              <td className="number">{item.noPayment}</td>
              <td className="number total">{item.total}</td>
              <td className="number amount">{formatCurrency(item.amountPaid || 0)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan="2">Total</td>
            <td className="number">{barData.reduce((sum, item) => sum + (item.fullyPaid || 0), 0)}</td>
            <td className="number">{barData.reduce((sum, item) => sum + (item.moreThanHalf || 0), 0)}</td>
            <td className="number">{barData.reduce((sum, item) => sum + (item.initiated || 0), 0)}</td>
            <td className="number">{barData.reduce((sum, item) => sum + (item.noPayment || 0), 0)}</td>
            <td className="number total">{barData.reduce((sum, item) => sum + (item.total || 0), 0)}</td>
            <td className="number amount">{formatCurrency(barData.reduce((sum, item) => sum + (item.amountPaid || 0), 0))}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
