import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { PiChartLine, PiCheckCircle, PiWarningCircle } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { api, safeRequest } from "../../lib/api";
import { formatCurrency, readMetric, toList } from "../../lib/dashboard-data";
import "../MvpPages.css";

export default function Principal_Dashboard() {
  const [overview, setOverview] = useState({});
  const [approvals, setApprovals] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setIsLoading(true);
      setError("");
      const [overviewRes, approvalsRes] = await Promise.all([
        safeRequest(() => api.get("/analytics/overview")),
        safeRequest(() => api.get("/approvals"))
      ]);
      setOverview(overviewRes.data || {});
      setApprovals(toList(approvalsRes.data));
      setError(overviewRes.error || approvalsRes.error || "");
      setIsLoading(false);
    };
    loadDashboard();
  }, []);

  const pendingApprovals = useMemo(
    () => approvals.filter((item) => String(item.status || "").toLowerCase() === "pending"),
    [approvals]
  );

  const institutionKpi = useMemo(() => {
    const metric = readMetric(overview, [
      "institution kpi score",
      "institution kpi",
      "academic progress",
      "performance"
    ]);
    if (metric > 0) return `${Math.round(metric)}%`;
    if (approvals.length > 0) {
      const done = approvals.filter((item) =>
        ["approved", "completed"].includes(String(item.status || "").toLowerCase())
      ).length;
      return `${Math.round((done / approvals.length) * 100)}%`;
    }
    return "0%";
  }, [approvals, overview]);

  const financeSummary = useMemo(() => {
    const value = readMetric(overview, [
      "total fees paid",
      "monthly revenue",
      "revenue",
      "fees collected"
    ]);
    return formatCurrency(value);
  }, [overview]);

  const academicPerformance = useMemo(() => {
    const metric = readMetric(overview, [
      "students fully paid",
      "fully paid students"
    ]);
    const total = readMetric(overview, ["total students", "students"]);
    if (total > 0) return `${Math.round((metric / total) * 100)}%`;
    return "0%";
  }, [overview]);

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Principal Dashboard | Adboard</title>
      </Helmet>
      <div className="container principal-dashboard">
        <PageHeader
          title="Principal Dashboard"
          subtitle="Institution KPIs, summaries, and approval queues."
        />

        <section className="mvp-section">
          <div className="mvp-grid cols-4">
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Institution KPI score</div>
                <div className="mvp-kpi-value">{institutionKpi}</div>
              </div>
              <PiChartLine size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Finance summary</div>
                <div className="mvp-kpi-value">{financeSummary}</div>
              </div>
              <PiChartLine size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Academic performance</div>
                <div className="mvp-kpi-value">{academicPerformance}</div>
              </div>
              <PiCheckCircle size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Pending approvals</div>
                <div className="mvp-kpi-value">{pendingApprovals.length}</div>
              </div>
              <PiWarningCircle size={24} />
            </div>
          </div>
        </section>

        <section className="mvp-section">
          <div className="mvp-card">
            <h3 className="mvp-section-title">Pending approvals</h3>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [0, 1, 2].map((item) => (
                    <tr key={`skeleton-${item}`}>
                      {Array.from({ length: 2 }).map((_, idx) => (
                        <td key={idx}>
                          <Skeleton style={{ width: "80%", height: 12 }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : error && pendingApprovals.length === 0 ? (
                  <tr>
                    <td colSpan="2">
                      <EmptyState
                        icon={<PiWarningCircle />}
                        title="Unable to load approvals"
                        message={error}
                      />
                    </td>
                  </tr>
                ) : pendingApprovals.length === 0 ? (
                  <tr>
                    <td colSpan="2">
                      <EmptyState
                        icon={<PiWarningCircle />}
                        title="No pending approvals"
                        message="Pending requests will appear once departments submit them."
                      />
                    </td>
                  </tr>
                ) : (
                  pendingApprovals.slice(0, 6).map((item, index) => (
                    <tr key={item.id || item._id || `pending-${index}`}>
                      <td>{item.title || item.request || item.item || "-"}</td>
                      <td>{item.status || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

