import { useMemo, useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet";
import { PiClipboardText, PiRocketLaunch, PiPlus } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "../MvpPages.css";
import { api, safeRequest } from "../../lib/api";

const initialRequests = [];
const initialDeployments = [];

export default function Projects() {
  const [requests, setRequests] = useState(initialRequests);
  const [deployments, setDeployments] = useState(initialDeployments);
  const [form, setForm] = useState({ title: "", priority: "Medium", owner: "IT Desk" });
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef(null);

  useEffect(() => {
    const loadProjects = async () => {
      setIsLoading(true);
      setError("");
      const [reqRes, depRes] = await Promise.all([
        safeRequest(() => api.get("/it/requests")),
        safeRequest(() => api.get("/it/deployments"))
      ]);

      if (reqRes.data) {
        const list = Array.isArray(reqRes.data) ? reqRes.data : reqRes.data.items || reqRes.data.data || [];
        setRequests(list);
      } else if (reqRes.error) {
        setRequests([]);
        setError(reqRes.error);
      }

      if (depRes.data) {
        const list = Array.isArray(depRes.data) ? depRes.data : depRes.data.items || depRes.data.data || [];
        setDeployments(list);
      } else if (depRes.error) {
        setDeployments([]);
        setError(depRes.error);
      }

      setIsLoading(false);
    };
    loadProjects();
  }, []);

  const filteredRequests = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return requests.filter((req) => (!normalized ? true : req.title.toLowerCase().includes(normalized)));
  }, [requests, query]);

  const addRequest = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) return;
    setIsSaving(true);
    setError("");
    const payload = {
      title: form.title.trim(),
      priority: form.priority,
      owner: form.owner
    };
    const { data, error: saveError } = await safeRequest(() =>
      api.post("/it/requests", payload)
    );
    if (saveError) {
      setError(saveError);
      setIsSaving(false);
      return;
    }
    if (data) {
      setRequests((prev) => [data, ...prev]);
    }
    setForm({ title: "", priority: "Medium", owner: "IT Desk" });
    setIsSaving(false);
  };

  const handleNewRequest = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Projects | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="IT Projects"
          subtitle="Track IT requests and deployment progress."
          actions={
            <button className="btn btn-outline" onClick={handleNewRequest}>
              <PiPlus /> New request
            </button>
          }
        />

        <div className="mvp-grid cols-2">
          <div className="mvp-card">
            <div className="mvp-section-title">
              <PiClipboardText /> IT requests
            </div>
            <div className="mvp-toolbar">
              <input
                className="mvp-input"
                placeholder="Search requests"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Owner</th>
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
                        title="Unable to load requests"
                        message={error}
                      />
                    </td>
                  </tr>
                ) : filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan="4">
                      <EmptyState
                        icon={<PiClipboardText />}
                        title="No IT requests"
                        message="Requests will show here once submitted."
                      />
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => (
                    <tr key={req.id || req._id}>
                      <td>{req.title || req.subject || "-"}</td>
                      <td>{req.priority || "-"}</td>
                      <td>{req.status || "-"}</td>
                      <td>{req.owner || req.team || "-"}</td>
                    </tr>
                  ))
                )}
            </tbody>
          </table>
            <form ref={formRef} className="mvp-section" onSubmit={addRequest}>
              <div className="mvp-form-grid">
                <input
                  className="mvp-input"
                  placeholder="Request title"
                  value={form.title}
                  onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                />
                <select
                  className="mvp-select"
                  value={form.priority}
                  onChange={(event) => setForm((prev) => ({ ...prev, priority: event.target.value }))}
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
                <input
                  className="mvp-input"
                  placeholder="Owner team"
                  value={form.owner}
                  onChange={(event) => setForm((prev) => ({ ...prev, owner: event.target.value }))}
                />
              </div>
              <div className="mvp-form-actions">
                <button className="btn btn-primary" type="submit" disabled={isSaving}>
                  {isSaving ? "Saving..." : "Add request"}
                </button>
              </div>
            </form>
          </div>

          <div className="mvp-card">
            <div className="mvp-section-title">
              <PiRocketLaunch /> Deployment tracking
            </div>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>Release</th>
                  <th>Environment</th>
                  <th>Status</th>
                </tr>
              </thead>
            <tbody>
                {isLoading ? (
                  [0, 1, 2].map((item) => (
                    <tr key={item}>
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <td key={idx}>
                          <Skeleton style={{ width: "80%", height: 12 }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan="3">
                      <EmptyState
                        icon={<PiRocketLaunch />}
                        title="Unable to load deployments"
                        message={error}
                      />
                    </td>
                  </tr>
                ) : deployments.length === 0 ? (
                  <tr>
                    <td colSpan="3">
                      <EmptyState
                        icon={<PiRocketLaunch />}
                        title="No deployments"
                        message="Release tracking will appear here."
                      />
                    </td>
                  </tr>
                ) : (
                  deployments.map((dep) => (
                    <tr key={dep.id || dep._id}>
                      <td>{dep.name || dep.release || "-"}</td>
                      <td>{dep.env || dep.environment || "-"}</td>
                      <td>{dep.status || "-"}</td>
                    </tr>
                  ))
                )}
            </tbody>
          </table>
            <p className="mvp-muted" style={{ marginTop: 10 }}>
              Deployment approvals are coordinated with the principal office.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

