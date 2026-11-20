import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { PiClipboardText, PiCheckCircle } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { api, safeRequest } from "../../lib/api";
import { toList } from "../../lib/dashboard-data";
import "../MvpPages.css";

export default function Management() {
  const [items, setItems] = useState([]);
  const [committees, setCommittees] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPage = async () => {
      setIsLoading(true);
      setError("");
      const [approvalsRes, committeesRes] = await Promise.all([
        safeRequest(() => api.get("/approvals")),
        safeRequest(() => api.get("/committees"))
      ]);

      setItems(toList(approvalsRes.data));
      setCommittees(toList(committeesRes.data));
      setError(approvalsRes.error || committeesRes.error || "");
      setIsLoading(false);
    };
    loadPage();
  }, []);

  const approvePolicy = async (id) => {
    if (!id) return;
    setIsSaving(true);
    const { data, error: updateError } = await safeRequest(() =>
      api.patch(`/approvals/${id}`, { status: "Approved" })
    );
    if (updateError) {
      setError(updateError);
      setIsSaving(false);
      return;
    }
    if (data) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id || item._id === id ? { ...item, ...data } : item
        )
      );
    }
    setIsSaving(false);
  };

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Management | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Management"
          subtitle="Policy approvals, staff oversight, and committee resolutions."
        />

        <div className="mvp-grid cols-2">
          <div className="mvp-card">
            <h3 className="mvp-section-title">
              <PiClipboardText /> Policy approvals
            </h3>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>Policy</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [0, 1, 2].map((row) => (
                    <tr key={`skeleton-${row}`}>
                      {Array.from({ length: 4 }).map((_, idx) => (
                        <td key={idx}>
                          <Skeleton style={{ width: "80%", height: 12 }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : error && items.length === 0 ? (
                  <tr>
                    <td colSpan="4">
                      <EmptyState
                        icon={<PiClipboardText />}
                        title="Unable to load policy approvals"
                        message={error}
                      />
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan="4">
                      <EmptyState
                        icon={<PiClipboardText />}
                        title="No policy approvals"
                        message="Policy requests will appear once submitted."
                      />
                    </td>
                  </tr>
                ) : (
                  items.map((item, index) => (
                    <tr key={item.id || item._id || `policy-${index}`}>
                      <td>{item.title || item.request || "-"}</td>
                      <td>{item.owner || item.department || item.requestedBy || "-"}</td>
                      <td>{item.status || "-"}</td>
                      <td>
                        {String(item.status || "").toLowerCase() === "pending" && (
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={() => approvePolicy(item.id || item._id)}
                            disabled={isSaving}
                          >
                            <PiCheckCircle /> Approve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mvp-card">
            <h3 className="mvp-section-title">Committees</h3>
            <div className="mvp-list">
              {isLoading ? (
                [0, 1].map((item) => (
                  <div key={`committee-skeleton-${item}`} className="mvp-list-item">
                    <Skeleton style={{ width: "60%", height: 12 }} />
                    <Skeleton style={{ width: "80%", height: 10, marginTop: 6 }} />
                  </div>
                ))
              ) : committees.length === 0 ? (
                <EmptyState
                  icon={<PiClipboardText />}
                  title="No committee updates"
                  message="Committee reports will appear here."
                />
              ) : (
                committees.map((committee, index) => (
                  <div key={committee.id || committee._id || `committee-${index}`} className="mvp-list-item">
                    <strong>{committee.name || committee.committee || "Committee"}</strong>
                    <p className="mvp-muted">{committee.report || committee.summary || "-"}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

