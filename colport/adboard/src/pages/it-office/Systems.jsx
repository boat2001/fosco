import { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { PiShieldCheck, PiDatabase, PiPlug, PiUsersThree } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "../MvpPages.css";
import { api, safeRequest } from "../../lib/api";

const initialUsers = [];
const initialIntegrations = [];

export default function Systems() {
  const [users, setUsers] = useState(initialUsers);
  const [integrations, setIntegrations] = useState(initialIntegrations);
  const [backups, setBackups] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSystems = async () => {
      setIsLoading(true);
      setError("");
      const [usersRes, integrationsRes, backupsRes] = await Promise.all([
        safeRequest(() => api.get("/systems/users")),
        safeRequest(() => api.get("/systems/integrations")),
        safeRequest(() => api.get("/systems/backups"))
      ]);

      if (usersRes.data) {
        const list = Array.isArray(usersRes.data) ? usersRes.data : usersRes.data.items || usersRes.data.data || [];
        setUsers(list);
      } else if (usersRes.error) {
        setUsers([]);
        setError(usersRes.error);
      }

      if (integrationsRes.data) {
        const list = Array.isArray(integrationsRes.data)
          ? integrationsRes.data
          : integrationsRes.data.items || integrationsRes.data.data || [];
        setIntegrations(list);
      } else if (integrationsRes.error) {
        setIntegrations([]);
        setError(integrationsRes.error);
      }

      if (backupsRes.data) {
        const list = Array.isArray(backupsRes.data) ? backupsRes.data : backupsRes.data.items || backupsRes.data.data || [];
        setBackups(list);
      } else if (backupsRes.error) {
        setBackups([]);
        setError(backupsRes.error);
      }

      setIsLoading(false);
    };
    loadSystems();
  }, []);

  const toggleAccess = async (id) => {
    if (!id) return;
    const target = users.find((user) => (user.id || user._id) === id);
    const nextAccess = target?.access === "Admin" ? "Viewer" : "Admin";
    setIsSaving(true);
    const { data, error: updateError } = await safeRequest(
      () => api.patch(`/systems/users/${id}`, { access: nextAccess }),
      {
        successMessage: `Access updated to ${nextAccess}.`,
        errorTitle: "Could not update user access",
        reportPath: "/reported-issues",
        allowRetry: true
      }
    );
    if (updateError) {
      setError(updateError);
      setIsSaving(false);
      return;
    }
    if (data) {
      setUsers((prev) =>
        prev.map((user) =>
          user.id === id || user._id === id ? { ...user, ...data } : user
        )
      );
    }
    setIsSaving(false);
  };

  const toggleIntegration = async (id) => {
    if (!id) return;
    const target = integrations.find((intg) => (intg.id || intg._id) === id);
    const nextStatus = target?.status === "Online" ? "Paused" : "Online";
    setIsSaving(true);
    const { data, error: updateError } = await safeRequest(
      () => api.patch(`/systems/integrations/${id}`, { status: nextStatus }),
      {
        successMessage: `Integration ${nextStatus === "Online" ? "resumed" : "paused"}.`,
        errorTitle: "Could not update integration",
        reportPath: "/reported-issues",
        allowRetry: true
      }
    );
    if (updateError) {
      setError(updateError);
      setIsSaving(false);
      return;
    }
    if (data) {
      setIntegrations((prev) =>
        prev.map((intg) =>
          intg.id === id || intg._id === id ? { ...intg, ...data } : intg
        )
      );
    }
    setIsSaving(false);
  };

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Systems | Adboard</title>
      </Helmet>
      <div className="container systems">
        <PageHeader
          title="Systems"
          subtitle="Manage access, backups, and integration health."
        />

        <div className="mvp-grid cols-2">
          <div className="mvp-card">
            <div className="mvp-section-title">
              <PiUsersThree /> User access
            </div>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Access</th>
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
                        icon={<PiUsersThree />}
                        title="Unable to load user access"
                        message={error}
                      />
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan="4">
                      <EmptyState
                        icon={<PiUsersThree />}
                        title="No access records"
                        message="Access roles will appear once configured."
                      />
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id || user._id}>
                      <td>{user.name || user.email || "-"}</td>
                      <td>{user.role || user.title || "-"}</td>
                      <td>{user.access || user.permission || "-"}</td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => toggleAccess(user.id || user._id)}
                          disabled={isSaving}
                        >
                          {isSaving ? "Updating..." : "Toggle"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mvp-card">
            <div className="mvp-section-title">
              <PiDatabase /> Backup schedule
            </div>
            <div className="mvp-list">
              {isLoading ? (
                [0, 1].map((item) => (
                  <div key={item} className="mvp-list-item">
                    <Skeleton style={{ width: "60%", height: 12 }} />
                    <Skeleton style={{ width: "40%", height: 10, marginTop: 6 }} />
                  </div>
                ))
              ) : error ? (
                <EmptyState
                  icon={<PiDatabase />}
                  title="Unable to load backups"
                  message={error}
                />
              ) : backups.length === 0 ? (
                <EmptyState
                  icon={<PiDatabase />}
                  title="No backup schedules"
                  message="Set up backups to protect system data."
                />
              ) : (
                backups.map((backup) => (
                  <div key={backup.id || backup._id} className="mvp-list-item">
                    <h4>{backup.name || "Backup"}</h4>
                    <p className="mvp-muted">Frequency: {backup.frequency || "-"}</p>
                    <p className="mvp-muted">Next run: {backup.nextRun || "-"}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="mvp-card mvp-section">
          <div className="mvp-section-title">
            <PiPlug /> Integrations
          </div>
          <table className="mvp-table">
            <thead>
              <tr>
                <th>Integration</th>
                <th>Status</th>
                <th>Owner</th>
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
                      icon={<PiPlug />}
                      title="Unable to load integrations"
                      message={error}
                    />
                  </td>
                </tr>
              ) : integrations.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <EmptyState
                      icon={<PiPlug />}
                      title="No integrations configured"
                      message="Connect services to see status here."
                    />
                  </td>
                </tr>
              ) : (
                integrations.map((intg) => (
                  <tr key={intg.id || intg._id}>
                    <td>{intg.name || intg.integration || "-"}</td>
                    <td>{intg.status || "-"}</td>
                    <td>{intg.owner || "-"}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => toggleIntegration(intg.id || intg._id)}
                        disabled={isSaving}
                      >
                        {isSaving ? "Updating..." : intg.status === "Online" ? "Pause" : "Resume"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
          </tbody>
        </table>
          <div className="mvp-muted" style={{ marginTop: 8 }}>
            <PiShieldCheck /> Integration actions are logged for audit.
          </div>
        </div>
      </div>
    </main>
  );
}

