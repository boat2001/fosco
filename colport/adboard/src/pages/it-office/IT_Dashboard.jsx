import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import {
  PiUsersThree,
  PiWarningCircle,
  PiCloudCheck,
  PiArrowRight,
  PiRadioactiveFill
} from "react-icons/pi";
import PageHeader from "../../../components/ui/PageHeader";
import EmptyState from "../../../components/ui/EmptyState";
import Skeleton from "../../../components/ui/Skeleton";
import { api, safeRequest } from "../../../lib/api";
import { formatDate, toList } from "../../../lib/dashboard-data";
import "../MvpPages.css";

const CLOSED_STATUSES = ["resolved", "completed", "closed", "approved", "done"];

export default function IT_Dashboard() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState({
    uptime: "0.00%",
    activeAdmins: 0,
    openIncidents: 0,
    integrationsOnline: 0,
    integrationsTotal: 0
  });
  const [incidentFeed, setIncidentFeed] = useState([]);

  useEffect(() => {
    const loadDashboard = async () => {
      setIsLoading(true);
      setError("");

      const [usersRes, integrationsRes, requestsRes] = await Promise.all([
        safeRequest(() => api.get("/systems/users")),
        safeRequest(() => api.get("/systems/integrations")),
        safeRequest(() => api.get("/it/requests"))
      ]);

      const users = toList(usersRes.data);
      const integrations = toList(integrationsRes.data);
      const requests = toList(requestsRes.data);

      const activeAdmins = users.filter((user) => {
        const raw = String(user.access || user.permission || user.role || "").toLowerCase();
        return raw.includes("admin");
      }).length;

      const onlineIntegrations = integrations.filter((integration) =>
        String(integration.status || "").toLowerCase() === "online"
      ).length;

      const openIncidents = requests.filter((request) => {
        const status = String(request.status || "").toLowerCase();
        return status && !CLOSED_STATUSES.includes(status);
      });

      const uptimeValue = integrations.length > 0
        ? ((onlineIntegrations / integrations.length) * 100).toFixed(2)
        : "0.00";

      setSummary({
        uptime: `${uptimeValue}%`,
        activeAdmins,
        openIncidents: openIncidents.length,
        integrationsOnline: onlineIntegrations,
        integrationsTotal: integrations.length
      });

      const incidents = requests
        .slice()
        .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
        .slice(0, 6)
        .map((item, index) => ({
          id: item.id || item._id || `incident-${index}`,
          title: item.title || item.subject || "Incident",
          status: item.status || "Pending",
          owner: item.owner || item.team || item.assignee || "IT Desk",
          updatedAt: formatDate(item.updatedAt || item.createdAt)
        }));

      setIncidentFeed(incidents);

      const loadError = usersRes.error || integrationsRes.error || requestsRes.error || "";
      setError(loadError);
      setIsLoading(false);
    };

    loadDashboard();
  }, []);

  const integrationText = useMemo(() => {
    if (!summary.integrationsTotal) return "0/0 online";
    return `${summary.integrationsOnline}/${summary.integrationsTotal} online`;
  }, [summary.integrationsOnline, summary.integrationsTotal]);

  return (
    <main className="mvp-page">
      <Helmet>
        <title>IT Dashboard | Adboard</title>
      </Helmet>

      <div className="container it-dashboard">
        <PageHeader
          title="IT Office Dashboard"
          subtitle="System uptime, access activity, and operational alerts."
        />

        <section className="mvp-section">
          <div className="mvp-grid cols-4">
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">System uptime</div>
                <div className="mvp-kpi-value">{summary.uptime}</div>
              </div>
              <PiRadioactiveFill size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Active admins</div>
                <div className="mvp-kpi-value">{summary.activeAdmins}</div>
              </div>
              <PiUsersThree size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Open incidents</div>
                <div className="mvp-kpi-value">{summary.openIncidents}</div>
              </div>
              <PiWarningCircle size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Integrations</div>
                <div className="mvp-kpi-value">{integrationText}</div>
              </div>
              <PiCloudCheck size={24} />
            </div>
          </div>
        </section>

        <section className="mvp-section">
          <div className="mvp-card">
            <div className="mvp-toolbar">
              <div>
                <h3 className="mvp-section-title">Latest incidents</h3>
                <p className="mvp-muted">Summary only. Full details live in Systems.</p>
              </div>
              <Link to="/systems" className="btn btn-outline">
                View systems <PiArrowRight />
              </Link>
            </div>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Status</th>
                  <th>Owner</th>
                  <th>Last update</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [0, 1, 2].map((item) => (
                    <tr key={`skeleton-${item}`}>
                      {Array.from({ length: 4 }).map((_, idx) => (
                        <td key={idx}>
                          <Skeleton style={{ width: "80%", height: 12 }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : error && incidentFeed.length === 0 ? (
                  <tr>
                    <td colSpan="4">
                      <EmptyState
                        icon={<PiWarningCircle />}
                        title="Unable to load incidents"
                        message={error}
                      />
                    </td>
                  </tr>
                ) : incidentFeed.length === 0 ? (
                  <tr>
                    <td colSpan="4">
                      <EmptyState
                        icon={<PiWarningCircle />}
                        title="No incident records"
                        message="Incident feed will appear once requests are created."
                      />
                    </td>
                  </tr>
                ) : (
                  incidentFeed.map((item) => (
                    <tr key={item.id}>
                      <td>{item.title}</td>
                      <td>{item.status}</td>
                      <td>{item.owner}</td>
                      <td>{item.updatedAt}</td>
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

