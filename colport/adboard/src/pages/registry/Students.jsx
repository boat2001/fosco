import { useMemo, useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { PiUserList, PiMagnifyingGlass } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "../MvpPages.css";
import { api, safeRequest } from "../../lib/api";

const initialStudents = [];

export default function Students() {
  const [students, setStudents] = useState(initialStudents);
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStudents = async () => {
      setIsLoading(true);
      setError("");
      const { data, error: loadError } = await safeRequest(() =>
        api.get("/students")
      );
      if (data) {
        const list = Array.isArray(data) ? data : data.items || data.data || [];
        setStudents(list);
      } else if (loadError) {
        setError(loadError);
        setStudents([]);
      }
      setIsLoading(false);
    };
    loadStudents();
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return students.filter((student) => {
      const matchesQuery =
        !normalized ||
        student.name.toLowerCase().includes(normalized) ||
        student.indexNo.toLowerCase().includes(normalized);
      const matchesLevel = levelFilter === "all" || student.level === levelFilter;
      const matchesStatus = statusFilter === "all" || student.status === statusFilter;
      return matchesQuery && matchesLevel && matchesStatus;
    });
  }, [students, query, levelFilter, statusFilter]);

  const updateStudent = async (id, payload) => {
    if (!id) return;
    setIsSaving(true);
    const { data, error: updateError } = await safeRequest(() =>
      api.patch(`/students/${id}`, payload)
    );
    if (updateError) {
      setError(updateError);
      setIsSaving(false);
      return;
    }
    if (data) {
      setStudents((prev) =>
        prev.map((student) =>
          student.id === id || student._id === id ? { ...student, ...data } : student
        )
      );
    }
    setIsSaving(false);
  };

  const assignIndex = (id) => {
    const nextIndex = `FOS/${new Date().getFullYear()}/${Math.floor(Math.random() * 9000 + 1000)}`;
    updateStudent(id, { indexNo: nextIndex });
  };

  const updateStatus = (id, status) => {
    updateStudent(id, { status });
  };

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Students | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Students"
          subtitle="Admissions, profiles, index numbers, and status changes."
        />

        <div className="mvp-card">
          <div className="mvp-toolbar">
            <div className="mvp-filters">
              <div className="mvp-chip">
                <PiMagnifyingGlass />
                <input
                  className="mvp-input compact"
                  placeholder="Search student or index"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <select
                className="mvp-select"
                value={levelFilter}
                onChange={(event) => setLevelFilter(event.target.value)}
              >
                <option value="all">All levels</option>
                <option value="100">Level 100</option>
                <option value="200">Level 200</option>
                <option value="300">Level 300</option>
                <option value="400">Level 400</option>
              </select>
              <select
                className="mvp-select"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All status</option>
                <option value="Admitted">Admitted</option>
                <option value="Active">Active</option>
                <option value="Deferred">Deferred</option>
                <option value="Withdrawn">Withdrawn</option>
                <option value="Graduated">Graduated</option>
              </select>
            </div>
            <span className="mvp-muted">
              {isLoading ? "Loading..." : `${filtered.length} records`}
            </span>
          </div>

          <table className="mvp-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Index no.</th>
                <th>Level</th>
                <th>Programme</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [0, 1, 2].map((item) => (
                  <tr key={item}>
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <td key={idx}>
                        <Skeleton style={{ width: "80%", height: 12 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan="6">
                    <EmptyState
                      icon={<PiUserList />}
                      title="Unable to load students"
                      message={error}
                    />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6">
                    <EmptyState
                      icon={<PiUserList />}
                      title="No student records"
                      message="Student profiles will appear here once admitted."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((student) => (
                  <tr key={student.id || student._id}>
                    <td>{student.name || `${student.firstName || ""} ${student.lastName || ""}`.trim() || "-"}</td>
                    <td>{student.indexNo || student.studentId || "-"}</td>
                    <td>{student.level || student.year || "-"}</td>
                    <td>{student.programme || student.program || "-"}</td>
                    <td>
                      <select
                        className="mvp-select"
                        value={student.status || "Active"}
                        onChange={(event) => updateStatus(student.id || student._id, event.target.value)}
                        disabled={isSaving}
                      >
                        <option value="Admitted">Admitted</option>
                        <option value="Active">Active</option>
                        <option value="Deferred">Deferred</option>
                        <option value="Withdrawn">Withdrawn</option>
                        <option value="Graduated">Graduated</option>
                      </select>
                    </td>
                    <td>
                      {!student.indexNo && (
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => assignIndex(student.id || student._id)}
                          disabled={isSaving}
                        >
                          {isSaving ? "Assigning..." : "Assign index"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="mvp-muted" style={{ marginTop: 8 }}>
            <PiUserList /> Status changes are tracked in the audit log.
          </div>
        </div>
      </div>
    </main>
  );
}

