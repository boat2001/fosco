import { useMemo, useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { PiChecks, PiXCircle, PiMagnifyingGlass } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "../MvpPages.css";
import { api, safeRequest } from "../../lib/api";

const initialRequests = [];

export default function Approvals() {
  const [requests, setRequests] = useState(initialRequests);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadRequests = async () => {
      setIsLoading(true);
      setError("");
      const { data, error: loadError } = await safeRequest(() =>
        api.get("/approvals")
      );
      if (data) {
        const list = Array.isArray(data) ? data : data.items || data.data || [];
        setRequests(list);
      } else if (loadError) {
        setError(loadError);
        setRequests([]);
      }
      setIsLoading(false);
    };
    loadRequests();
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return requests.filter((req) => {
      const matchesQuery =
        !normalized ||
        req.title.toLowerCase().includes(normalized) ||
        req.department.toLowerCase().includes(normalized);
      const matchesStatus = statusFilter === "all" || req.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [requests, query, statusFilter]);

  const updateStatus = async (id, status) => {
    if (!id) return;
    const { data, error: updateError } = await safeRequest(() =>
      api.patch(`/approvals/${id}`, { status })
    );
    if (updateError) {
      setError(updateError);
      return;
    }
    if (data) {
      setRequests((prev) =>
        prev.map((req) =>
          req.id === id || req._id === id ? { ...req, ...data } : req
        )
      );
    }
  };

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Approvals | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Approvals"
          subtitle="Review expense requests and approve department funding."
        />

        <div className="mvp-card">
          <div className="mvp-toolbar">
            <div className="mvp-filters">
              <div className="mvp-chip">
                <PiMagnifyingGlass />
                <input
                  className="mvp-input compact"
                  placeholder="Search requests"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <select
                className="mvp-select"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All status</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <span className="mvp-muted">
              {isLoading ? "Loading..." : `${filtered.length} requests`}
            </span>
          </div>

          <table className="mvp-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Request</th>
                <th>Amount (GHS)</th>
                <th>Requested by</th>
                <th>Status</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [0, 1, 2].map((item) => (
                  <tr key={item}>
                    {Array.from({ length: 7 }).map((_, idx) => (
                      <td key={idx}>
                        <Skeleton style={{ width: "80%", height: 12 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan="7">
                    <EmptyState
                      icon={<PiChecks />}
                      title="Unable to load approvals"
                      message={error}
                    />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <EmptyState
                      icon={<PiChecks />}
                      title="No approval requests"
                      message="Requests will appear once departments submit them."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((req) => (
                  <tr key={req.id || req._id}>
                    <td>{req.department || "-"}</td>
                    <td>{req.title || req.request || "-"}</td>
                    <td>{Number(req.amount || 0).toLocaleString()}</td>
                    <td>{req.requestedBy || req.requester || "-"}</td>
                    <td>{req.status || "-"}</td>
                    <td>{req.date || req.createdAt || "-"}</td>
                    <td>
                      {req.status === "Pending" && (
                        <div className="mvp-toolbar">
                          <button className="btn btn-sm btn-primary" onClick={() => updateStatus(req.id || req._id, "Approved")}>
                            <PiChecks /> Approve
                          </button>
                          <button className="btn btn-sm btn-outline" onClick={() => updateStatus(req.id || req._id, "Rejected")}>
                            <PiXCircle /> Reject
                          </button>
                        </div>
                      )}
                    </td>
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

