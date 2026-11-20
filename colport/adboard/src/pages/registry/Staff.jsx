import { useMemo, useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { PiUserGear, PiMagnifyingGlass } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "../MvpPages.css";
import { api, safeRequest } from "../../lib/api";

const initialStaff = [];

export default function Staff() {
  const [staff, setStaff] = useState(initialStaff);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStaff = async () => {
      setIsLoading(true);
      setError("");
      const { data, error: loadError } = await safeRequest(() =>
        api.get("/staff")
      );
      if (data) {
        const list = Array.isArray(data) ? data : data.items || data.data || [];
        setStaff(list);
      } else if (loadError) {
        setError(loadError);
        setStaff([]);
      }
      setIsLoading(false);
    };
    loadStaff();
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return staff.filter((member) => {
      const matchesQuery =
        !normalized ||
        member.name.toLowerCase().includes(normalized) ||
        member.role.toLowerCase().includes(normalized);
      const matchesStatus = statusFilter === "all" || member.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [staff, query, statusFilter]);

  const updateStatus = async (id, status) => {
    if (!id) return;
    setIsSaving(true);
    const { data, error: updateError } = await safeRequest(() =>
      api.patch(`/staff/${id}`, { status })
    );
    if (updateError) {
      setError(updateError);
      setIsSaving(false);
      return;
    }
    if (data) {
      setStaff((prev) =>
        prev.map((member) =>
          member.id === id || member._id === id ? { ...member, ...data } : member
        )
      );
    }
    setIsSaving(false);
  };

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Staff | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Staff Records"
          subtitle="Manage appointments, promotions, and leave status."
        />

        <div className="mvp-card">
          <div className="mvp-toolbar">
            <div className="mvp-filters">
              <div className="mvp-chip">
                <PiMagnifyingGlass />
                <input
                  className="mvp-input compact"
                  placeholder="Search staff"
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
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Promotion Review">Promotion Review</option>
              </select>
            </div>
            <span className="mvp-muted">
              {isLoading ? "Loading..." : `${filtered.length} records`}
            </span>
          </div>

          <table className="mvp-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Action type</th>
                <th>Status</th>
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
                      icon={<PiUserGear />}
                      title="Unable to load staff"
                      message={error}
                    />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <EmptyState
                      icon={<PiUserGear />}
                      title="No staff records"
                      message="Staff profiles will show once they’re added."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((member) => (
                  <tr key={member.id || member._id}>
                    <td>{member.name || `${member.firstName || ""} ${member.lastName || ""}`.trim() || "-"}</td>
                    <td>{member.role || member.title || "-"}</td>
                    <td>{member.action || member.actionType || "-"}</td>
                    <td>
                      <select
                        className="mvp-select"
                        value={member.status || "Active"}
                        onChange={(event) => updateStatus(member.id || member._id, event.target.value)}
                        disabled={isSaving}
                      >
                        <option value="Active">Active</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Promotion Review">Promotion Review</option>
                        <option value="Retired">Retired</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="mvp-muted" style={{ marginTop: 8 }}>
            <PiUserGear /> Status changes are audited.
          </div>
        </div>
      </div>
    </main>
  );
}

