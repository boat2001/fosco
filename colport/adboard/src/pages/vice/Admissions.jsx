import { useMemo, useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { PiUserPlus, PiMagnifyingGlass } from "react-icons/pi";
import PageHeader from "../../../components/ui/PageHeader";
import EmptyState from "../../../components/ui/EmptyState";
import Skeleton from "../../../components/ui/Skeleton";
import "../MvpPages.css";
import { api, safeRequest } from "../../../lib/api";

const initialIntake = [];

export default function Admissions() {
  const [intakes, setIntakes] = useState(initialIntake);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadIntakes = async () => {
      setIsLoading(true);
      setError("");
      const { data, error: loadError } = await safeRequest(() =>
        api.get("/admissions")
      );
      if (data) {
        const list = Array.isArray(data) ? data : data.items || data.data || [];
        setIntakes(list);
      } else if (loadError) {
        setError(loadError);
        setIntakes([]);
      }
      setIsLoading(false);
    };
    loadIntakes();
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return intakes.filter((item) => (!normalized ? true : item.programme.toLowerCase().includes(normalized)));
  }, [intakes, query]);

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Admissions | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Admissions"
          subtitle="Monitor intake tracking and acceptance rates."
        />

        <div className="mvp-card">
          <div className="mvp-toolbar">
            <div className="mvp-filters">
              <div className="mvp-chip">
                <PiMagnifyingGlass />
                <input
                  className="mvp-input compact"
                  placeholder="Search programmes"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            </div>
          </div>

          <table className="mvp-table">
            <thead>
              <tr>
                <th>Programme</th>
                <th>Applicants</th>
                <th>Accepted</th>
                <th>Acceptance rate</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [0, 1, 2].map((item) => (
                  <tr key={item}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <td key={idx}>
                        <Skeleton style={{ width: "80%", height: 12 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan="5">
                    <EmptyState
                      icon={<PiUserPlus />}
                      title="Unable to load admissions"
                      message={error}
                    />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <EmptyState
                      icon={<PiUserPlus />}
                      title="No intake records"
                      message="Admissions data will appear once synced."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id || item._id}>
                    <td>{item.programme || item.program || "-"}</td>
                    <td>{item.applicants || item.applicantCount || 0}</td>
                    <td>{item.accepted || item.acceptedCount || 0}</td>
                    <td>
                      {item.applicants
                        ? `${Math.round((item.accepted / item.applicants) * 100)}%`
                        : "-"}
                    </td>
                    <td>{item.status || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="mvp-muted" style={{ marginTop: 8 }}>
            <PiUserPlus /> Intake updates are shared with registry weekly.
          </div>
        </div>
      </div>
    </main>
  );
}

