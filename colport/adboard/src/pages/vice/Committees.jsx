import { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { PiClipboardText, PiFileText } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "../MvpPages.css";
import { api, safeRequest } from "../../lib/api";

const initialCommittees = [];

export default function Committees() {
  const [committees, setCommittees] = useState(initialCommittees);
  const [activeReport, setActiveReport] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCommittees = async () => {
      setIsLoading(true);
      setError("");
      const { data, error: loadError } = await safeRequest(() =>
        api.get("/committees")
      );
      if (data) {
        const list = Array.isArray(data) ? data : data.items || data.data || [];
        setCommittees(list);
      } else if (loadError) {
        setError(loadError);
        setCommittees([]);
      }
      setIsLoading(false);
    };
    loadCommittees();
  }, []);

  const downloadReport = (report) => {
    if (!report) return;
    const content = [
      `Committee: ${report.name || report.committee || "Committee"}`,
      `Status: ${report.status || "-"}`,
      "",
      report.report || report.summary || "No report details provided."
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `committee-report-${report.id || report._id || "report"}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Committees | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Committees"
          subtitle="Review committee reports and resolutions."
        />

        <div className="mvp-card">
          <table className="mvp-table">
            <thead>
              <tr>
                <th>Committee</th>
                <th>Report</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [0, 1, 2].map((item) => (
                  <tr key={item}>
                    {Array.from({ length: 4 }).map((_, idx) => (
                      <td key={idx}>
                        <Skeleton style={{ width: "80%", height: 12 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan="4">
                    <EmptyState
                      icon={<PiClipboardText />}
                      title="Unable to load committees"
                      message={error}
                    />
                  </td>
                </tr>
              ) : committees.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <EmptyState
                      icon={<PiClipboardText />}
                      title="No committee reports"
                      message="Committee updates will appear here."
                    />
                  </td>
                </tr>
              ) : (
                committees.map((item) => (
                  <tr key={item.id || item._id}>
                    <td>{item.name || item.committee || "-"}</td>
                    <td>{item.report || item.summary || "-"}</td>
                    <td>{item.status || "-"}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => setActiveReport(item)}
                      >
                        <PiFileText /> View report
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="mvp-muted" style={{ marginTop: 8 }}>
            <PiClipboardText /> Resolutions are tracked and archived.
          </div>
        </div>

        {activeReport && (
          <div className="mvp-card mvp-section">
            <div className="mvp-section-title">
              <PiFileText /> {activeReport.name || activeReport.committee || "Committee report"}
            </div>
            <p style={{ marginBottom: 16 }}>
              {activeReport.report || activeReport.summary || "No report details provided."}
            </p>
            <div className="mvp-form-actions">
              <button className="btn btn-secondary" onClick={() => downloadReport(activeReport)}>
                Download report
              </button>
              <button className="btn btn-outline" onClick={() => setActiveReport(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

