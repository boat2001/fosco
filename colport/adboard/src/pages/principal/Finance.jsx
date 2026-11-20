import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { PiChartLine, PiChecks } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { api, safeRequest } from "../../lib/api";
import { formatCurrency, readMetric, toList, toNumber } from "../../lib/dashboard-data";
import "../MvpPages.css";

export default function Finance() {
  const [overview, setOverview] = useState({});
  const [approvals, setApprovals] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPage = async () => {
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
    loadPage();
  }, []);

  const pendingApprovals = useMemo(
    () => approvals.filter((item) => String(item.status || "").toLowerCase() === "pending"),
    [approvals]
  );

  const budgetUtilization = useMemo(() => {
    const metric = readMetric(overview, [
      "budget utilization",
      "budget used",
      "budget utilization percent"
    ]);
    if (metric > 0) return `${Math.round(metric)}%`;
    if (approvals.length > 0) {
      const approved = approvals.filter((item) =>
        String(item.status || "").toLowerCase() === "approved"
      ).length;
      return `${Math.round((approved / approvals.length) * 100)}%`;
    }
    return "0%";
  }, [approvals, overview]);

  const financeSummary = [
    {
      id: "fs-01",
      metric: "Monthly revenue",
      value: formatCurrency(
        readMetric(overview, ["monthly revenue", "revenue", "total fees paid", "fees collected"])
      )
    },
    {
      id: "fs-02",
      metric: "Outstanding approvals",
      value: String(pendingApprovals.length)
    },
    {
      id: "fs-03",
      metric: "Budget utilization",
      value: budgetUtilization
    }
  ];

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Principal Finance | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Finance Overview"
          subtitle="Revenue summary and major approvals."
        />

        <div className="mvp-grid cols-3">
          {financeSummary.map((item) => (
            <div key={item.id} className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">{item.metric}</div>
                <div className="mvp-kpi-value">{item.value}</div>
              </div>
              <PiChartLine size={24} />
            </div>
          ))}
        </div>

        <div className="mvp-card mvp-section">
          <h3 className="mvp-section-title">
            <PiChecks /> Major approvals
          </h3>
          <table className="mvp-table">
            <thead>
              <tr>
                <th>Item</th>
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
              ) : error && approvals.length === 0 ? (
                <tr>
                  <td colSpan="3">
                    <EmptyState
                      icon={<PiChecks />}
                      title="Unable to load approvals"
                      message={error}
                    />
                  </td>
                </tr>
              ) : approvals.length === 0 ? (
                <tr>
                  <td colSpan="3">
                    <EmptyState
                      icon={<PiChecks />}
                      title="No approvals available"
                      message="Approval items will appear once submitted."
                    />
                  </td>
                </tr>
              ) : (
                approvals.slice(0, 8).map((item, index) => (
                  <tr key={item.id || item._id || `approval-${index}`}>
                    <td>{item.item || item.title || item.request || "-"}</td>
                    <td>{toNumber(item.amount).toLocaleString()}</td>
                    <td>{item.status || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

