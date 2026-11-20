import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import { PiChartLine, PiWarningCircle, PiClipboardText, PiArrowRight } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { api, safeRequest } from "../../lib/api";
import { formatCurrency, readMetric, toList, toNumber } from "../../lib/dashboard-data";
import "../MvpPages.css";

export default function Finance_Dashboard() {
  const [approvals, setApprovals] = useState([]);
  const [feeItems, setFeeItems] = useState([]);
  const [overview, setOverview] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setIsLoading(true);
      setError("");

      const [approvalsRes, feesRes, overviewRes] = await Promise.all([
        safeRequest(() => api.get("/approvals")),
        safeRequest(() => api.get("/fees/items")),
        safeRequest(() => api.get("/analytics/overview"))
      ]);

      setApprovals(toList(approvalsRes.data));
      setFeeItems(toList(feesRes.data));
      setOverview(overviewRes.data || {});

      setError(approvalsRes.error || feesRes.error || overviewRes.error || "");
      setIsLoading(false);
    };

    loadDashboard();
  }, []);

  const pendingApprovals = useMemo(
    () => approvals.filter((item) => String(item.status || "").toLowerCase() === "pending"),
    [approvals]
  );

  const budgetUtilization = useMemo(() => {
    const overviewValue = readMetric(overview, [
      "budget utilization",
      "budget utilization percent",
      "budget used",
      "budget usage"
    ]);
    if (overviewValue > 0) return `${Math.round(overviewValue)}%`;

    const approved = approvals.filter((item) => String(item.status || "").toLowerCase() === "approved").length;
    const total = approvals.length;
    return total > 0 ? `${Math.round((approved / total) * 100)}%` : "0%";
  }, [approvals, overview]);

  const monthlyRevenue = useMemo(() => {
    const value = readMetric(overview, [
      "monthly revenue",
      "revenue",
      "fees collected",
      "total fees paid",
      "payments amount"
    ]);
    return formatCurrency(value);
  }, [overview]);

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Finance Dashboard | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Finance Office Dashboard"
          subtitle="Budget utilization, billing highlights, and approvals."
        />

        <section className="mvp-section">
          <div className="mvp-grid cols-4">
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Budget utilization</div>
                <div className="mvp-kpi-value">{budgetUtilization}</div>
              </div>
              <PiChartLine size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Pending approvals</div>
                <div className="mvp-kpi-value">{pendingApprovals.length}</div>
              </div>
              <PiWarningCircle size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Fee items active</div>
                <div className="mvp-kpi-value">{feeItems.length}</div>
              </div>
              <PiClipboardText size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Monthly revenue</div>
                <div className="mvp-kpi-value">{monthlyRevenue}</div>
              </div>
              <PiChartLine size={24} />
            </div>
          </div>
        </section>

        <section className="mvp-section">
          <div className="mvp-card">
            <div className="mvp-toolbar">
              <div>
                <h3 className="mvp-section-title">Pending approvals</h3>
                <p className="mvp-muted">Summary only. Full details in approvals.</p>
              </div>
              <Link to="/approvals" className="btn btn-outline">
                View approvals <PiArrowRight />
              </Link>
            </div>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Amount (GHS)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [0, 1, 2].map((item) => (
                    <tr key={`skeleton-${item}`}>
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <td key={idx}>
                          <Skeleton style={{ width: "80%", height: 12 }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : error && pendingApprovals.length === 0 ? (
                  <tr>
                    <td colSpan="3">
                      <EmptyState
                        icon={<PiWarningCircle />}
                        title="Unable to load approvals"
                        message={error}
                      />
                    </td>
                  </tr>
                ) : pendingApprovals.length === 0 ? (
                  <tr>
                    <td colSpan="3">
                      <EmptyState
                        icon={<PiWarningCircle />}
                        title="No pending approvals"
                        message="New requests will appear once departments submit them."
                      />
                    </td>
                  </tr>
                ) : (
                  pendingApprovals.slice(0, 6).map((item, index) => (
                    <tr key={item.id || item._id || `approval-${index}`}>
                      <td>{item.title || item.request || "-"}</td>
                      <td>{toNumber(item.amount).toLocaleString()}</td>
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

