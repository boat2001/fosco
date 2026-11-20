import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { PiUsersThree, PiChartLine, PiWarningCircle } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import { api, safeRequest } from "../../lib/api";
import { readMetric, toList, toNumber } from "../../lib/dashboard-data";
import "../MvpPages.css";

export default function Vice_Dashboard() {
  const [admissions, setAdmissions] = useState([]);
  const [committees, setCommittees] = useState([]);
  const [overview, setOverview] = useState({});

  useEffect(() => {
    const loadDashboard = async () => {
      const [admissionsRes, committeesRes, overviewRes] = await Promise.all([
        safeRequest(() => api.get("/admissions")),
        safeRequest(() => api.get("/committees")),
        safeRequest(() => api.get("/analytics/overview"))
      ]);

      setAdmissions(toList(admissionsRes.data));
      setCommittees(toList(committeesRes.data));
      setOverview(overviewRes.data || {});
    };

    loadDashboard();
  }, []);

  const applicantsTotal = useMemo(
    () => admissions.reduce((sum, item) => sum + toNumber(item.applicants || item.applicantCount), 0),
    [admissions]
  );

  const acceptedTotal = useMemo(
    () => admissions.reduce((sum, item) => sum + toNumber(item.accepted || item.acceptedCount), 0),
    [admissions]
  );

  const enrollmentRate = useMemo(() => {
    if (applicantsTotal <= 0) return "0%";
    return `${Math.round((acceptedTotal / applicantsTotal) * 100)}%`;
  }, [acceptedTotal, applicantsTotal]);

  const academicProgress = useMemo(() => {
    const provided = readMetric(overview, [
      "academic progress",
      "performance",
      "institution kpi score"
    ]);
    if (provided > 0) return `${Math.round(provided)}%`;

    const studentsTotal = readMetric(overview, ["total students", "students"]);
    const fullyPaid = readMetric(overview, ["students fully paid", "fully paid students"]);
    if (studentsTotal > 0) return `${Math.round((fullyPaid / studentsTotal) * 100)}%`;
    return "0%";
  }, [overview]);

  const complianceAlerts = useMemo(
    () =>
      committees.filter((item) =>
        ["pending", "in progress", "needs attention"].includes(String(item.status || "").toLowerCase())
      ).length,
    [committees]
  );

  const admissionsSummary = [
    { id: "ad-01", metric: "Applications received", value: applicantsTotal.toLocaleString() },
    { id: "ad-02", metric: "Accepted", value: acceptedTotal.toLocaleString() },
    { id: "ad-03", metric: "Enrollment rate", value: enrollmentRate }
  ];

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Vice Principal Dashboard | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Vice Principal Dashboard"
          subtitle="Admissions stats and academic progress."
        />

        <section className="mvp-section">
          <div className="mvp-grid cols-4">
            {admissionsSummary.map((item) => (
              <div key={item.id} className="mvp-kpi">
                <div>
                  <div className="mvp-kpi-label">{item.metric}</div>
                  <div className="mvp-kpi-value">{item.value}</div>
                </div>
                <PiUsersThree size={24} />
              </div>
            ))}
            <div className="mvp-kpi">
              <div>
                <div className="mvp-kpi-label">Academic progress</div>
                <div className="mvp-kpi-value">{academicProgress}</div>
              </div>
              <PiChartLine size={24} />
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
      </div>
    </main>
  );
}

