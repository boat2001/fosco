import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { PiChartLine, PiCalendarCheck, PiWarningCircle } from "react-icons/pi";
import { useAuth } from "../../lib/auth-context";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { api, safeRequest } from "../../lib/api";
import { readMetric, toList, toNumber } from "../../lib/dashboard-data";
import "../MvpPages.css";

export default function Academics() {
  const { user } = useAuth();
  const isVice = user?.activeRole === "vice_principal";
  const [overview, setOverview] = useState({});
  const [admissions, setAdmissions] = useState([]);
  const [committees, setCommittees] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPage = async () => {
      setIsLoading(true);
      setError("");
      const [overviewRes, admissionsRes, committeesRes] = await Promise.all([
        safeRequest(() => api.get("/analytics/overview")),
        safeRequest(() => api.get("/admissions")),
        safeRequest(() => api.get("/committees"))
      ]);

      setOverview(overviewRes.data || {});
      setAdmissions(toList(admissionsRes.data));
      setCommittees(toList(committeesRes.data));
      setError(overviewRes.error || admissionsRes.error || committeesRes.error || "");
      setIsLoading(false);
    };
    loadPage();
  }, []);

  const admissionsWithRates = useMemo(
    () =>
      admissions.map((item, index) => {
        const applicants = toNumber(item.applicants || item.applicantCount);
        const accepted = toNumber(item.accepted || item.acceptedCount);
        const rate = applicants > 0 ? `${Math.round((accepted / applicants) * 100)}%` : "0%";
        return {
          id: item.id || item._id || `admission-${index}`,
          programme: item.programme || item.program || "Programme",
          status: rate,
          owner: item.status || "Admissions Office"
        };
      }),
    [admissions]
  );

  const performanceTrends = useMemo(
    () => [
      {
        id: "tr-01",
        metric: "Students fully paid",
        value: readMetric(overview, ["students fully paid", "fully paid students"]).toLocaleString()
      },
      {
        id: "tr-02",
        metric: "Students more than half",
        value: readMetric(overview, ["students more than half", "more than half students"]).toLocaleString()
      },
      {
        id: "tr-03",
        metric: "Students no payments",
        value: readMetric(overview, ["students no payments", "no payment students"]).toLocaleString()
      }
    ],
    [overview]
  );

  const readinessChecks = useMemo(
    () =>
      committees.map((item, index) => ({
        id: item.id || item._id || `committee-${index}`,
        item: item.name || item.committee || "Committee check",
        status: item.status || "Pending"
      })),
    [committees]
  );

  const academicPerformance = useMemo(() => {
    const totalStudents = readMetric(overview, ["total students", "students"]);
    const fullyPaid = readMetric(overview, ["students fully paid", "fully paid students"]);
    if (totalStudents > 0) return `${Math.round((fullyPaid / totalStudents) * 100)}%`;
    return "0%";
  }, [overview]);

  const timetableCompletion = useMemo(() => {
    if (admissionsWithRates.length === 0) return "0%";
    const totalRate = admissionsWithRates.reduce((sum, item) => sum + toNumber(item.status), 0);
    return `${Math.round(totalRate / admissionsWithRates.length)}%`;
  }, [admissionsWithRates]);

  const complianceAlerts = useMemo(
    () =>
      readinessChecks.filter((item) =>
        ["pending", "in progress", "needs attention"].includes(String(item.status || "").toLowerCase())
      ).length,
    [readinessChecks]
  );

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Academics | Adboard</title>
      </Helmet>
      <div className="container academics">
        <PageHeader
          title="Academics"
          subtitle={
            isVice
              ? "Timetables, lecturer compliance, and academic progress tracking."
              : "Performance trends and accreditation readiness."
          }
        />

        <section className="mvp-section">
          <div className="mvp-grid cols-3">
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Academic performance</div>
                <div className="mvp-kpi-value">{academicPerformance}</div>
              </div>
              <PiChartLine size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Timetable completion</div>
                <div className="mvp-kpi-value">{timetableCompletion}</div>
              </div>
              <PiCalendarCheck size={24} />
            </div>
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Compliance alerts</div>
                <div className="mvp-kpi-value">{complianceAlerts}</div>
              </div>
              <PiWarningCircle size={24} />
            </div>
          </div>
        </section>

        <div className="mvp-grid cols-2 mvp-section">
          <div className="mvp-card">
            <h3 className="mvp-section-title">
              {isVice ? "Timetables" : "Performance trends"}
            </h3>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>{isVice ? "Programme" : "Metric"}</th>
                  <th>{isVice ? "Status" : "Value"}</th>
                  <th>{isVice ? "Owner" : ""}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [0, 1, 2].map((row) => (
                    <tr key={`skeleton-a-${row}`}>
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <td key={idx}>
                          <Skeleton style={{ width: "80%", height: 12 }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : error && (isVice ? admissionsWithRates.length === 0 : performanceTrends.length === 0) ? (
                  <tr>
                    <td colSpan="3">
                      <EmptyState
                        icon={<PiChartLine />}
                        title="Unable to load academic data"
                        message={error}
                      />
                    </td>
                  </tr>
                ) : (isVice ? admissionsWithRates : performanceTrends).length === 0 ? (
                  <tr>
                    <td colSpan="3">
                      <EmptyState
                        icon={<PiChartLine />}
                        title="No academic records"
                        message="Data will appear here once admissions and analytics sync."
                      />
                    </td>
                  </tr>
                ) : (
                  (isVice ? admissionsWithRates : performanceTrends).map((item) => (
                    <tr key={item.id}>
                      <td>{isVice ? item.programme : item.metric}</td>
                      <td>{isVice ? item.status : item.value}</td>
                      <td>{isVice ? item.owner : ""}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mvp-card">
            <h3 className="mvp-section-title">
              {isVice ? "Lecturer compliance" : "Accreditation readiness"}
            </h3>
            <table className="mvp-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [0, 1, 2].map((row) => (
                    <tr key={`skeleton-b-${row}`}>
                      {Array.from({ length: 2 }).map((_, idx) => (
                        <td key={idx}>
                          <Skeleton style={{ width: "80%", height: 12 }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : readinessChecks.length === 0 ? (
                  <tr>
                    <td colSpan="2">
                      <EmptyState
                        icon={<PiWarningCircle />}
                        title="No readiness records"
                        message="Committee checks will appear here once submitted."
                      />
                    </td>
                  </tr>
                ) : (
                  readinessChecks.map((item) => (
                    <tr key={item.id}>
                      <td>{item.item}</td>
                      <td>{item.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}

