import { createPortal } from "react-dom";
import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import {
  FaCheckCircle,
  FaExclamationCircle,
  FaGlobeAfrica,
  FaLock,
  FaMapMarkerAlt,
  FaPaperPlane,
  FaPlus,
  FaRegFileAlt,
  FaRegThumbsUp,
  FaTimes,
  FaThumbsUp,
  FaUsers
} from "react-icons/fa";
import { useData } from "../lib/DataContext";
import "./ReportIssue.css";

const CATEGORY_OPTIONS = [
  "Facilities",
  "Academics",
  "Fees",
  "IT Support",
  "Security",
  "Welfare"
];

const CATEGORY_OFFICE_MAP = {
  Facilities: ["Estate & Facilities Office"],
  Academics: ["Academic Affairs Office"],
  Fees: ["Accounts Office"],
  "IT Support": ["ICT Support Office"],
  Security: ["Security Office"],
  Welfare: ["Dean of Students Office"]
};

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" }
];

const MY_REPORT_FILTERS = [
  { id: "all", label: "All" },
  { id: "public", label: "Public" },
  { id: "private", label: "Private" }
];

const COMMUNITY_FILTERS = [
  { id: "all", label: "All categories" },
  ...CATEGORY_OPTIONS.map((category) => ({ id: category, label: category }))
];

const INITIAL_FORM = {
  title: "",
  category: CATEGORY_OPTIONS[0],
  location: "",
  priority: "medium",
  visibility: "private",
  description: ""
};

const toSentenceCase = (value) =>
  String(value || "")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatDate = (value) => {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const getStatusTone = (status) => {
  if (status === "resolved") return "resolved";
  if (status === "resolving") return "resolving";
  if (status === "under_review") return "review";
  return "received";
};

const getPriorityTone = (priority) => {
  if (priority === "high") return "high";
  if (priority === "low") return "low";
  return "medium";
};

function ReportCard({
  report,
  mode = "mine",
  canSupport = false,
  isSupported = false,
  onToggleSupport
}) {
  const isPublic = report.visibility === "public";
  const statusTone = getStatusTone(report.status);
  const metaText = [report.category, report.location, formatDate(report.updatedAt || report.createdAt)]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className={`report-row status-${statusTone}`}>
      <span className={`report-tag status ${statusTone}`}>{toSentenceCase(report.status)}</span>

      <h3 className="report-row-title" title={report.title}>
        {report.title}
      </h3>

      <span className={`report-tag priority ${getPriorityTone(report.priority)}`}>
        {toSentenceCase(report.priority)}
      </span>

      <span className={`report-tag visibility ${isPublic ? "public" : "private"}`}>
        {isPublic ? <FaGlobeAfrica /> : <FaLock />}
        {isPublic ? "Public" : "Private"}
      </span>

      <span className="report-row-meta">{metaText}</span>

      {mode === "community" ? (
        <span className="report-row-owner">{report.ownerName}</span>
      ) : null}

      {mode === "community" && isPublic ? (
        <span className="report-row-supporters">
          <FaUsers />
          {report.supporters}
        </span>
      ) : null}

      {canSupport ? (
        <button
          type="button"
          className={`report-support-btn${isSupported ? " supported" : ""}`}
          onClick={() => onToggleSupport?.(report.id)}
        >
          {isSupported ? <FaThumbsUp /> : <FaRegThumbsUp />}
          {isSupported ? "Supported" : "Support"}
        </button>
      ) : null}

      <span className="report-reference">{report.reference}</span>
    </article>
  );
}

export default function ReportIssue() {
  const { currentUser, issueReports, submitIssueReport, toggleIssueSupport } = useData();
  const [formState, setFormState] = useState(INITIAL_FORM);
  const [myFilter, setMyFilter] = useState("all");
  const [communityFilter, setCommunityFilter] = useState("all");
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentUserId = String(currentUser?.id || currentUser?.studentId || "");
  const currentUserName = String(
    currentUser?.fullName ||
      [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(" ") ||
      currentUser?.username ||
      "Student"
  ).trim();

  const myReports = useMemo(
    () =>
      (Array.isArray(issueReports) ? issueReports : []).filter(
        (report) => String(report.ownerId) === currentUserId
      ),
    [currentUserId, issueReports]
  );

  const communityReports = useMemo(
    () =>
      (Array.isArray(issueReports) ? issueReports : []).filter(
        (report) =>
          String(report.ownerId) !== currentUserId && report.visibility === "public"
      ),
    [currentUserId, issueReports]
  );

  const filteredMyReports = useMemo(() => {
    if (myFilter === "all") return myReports;
    return myReports.filter((report) => report.visibility === myFilter);
  }, [myFilter, myReports]);

  const filteredCommunityReports = useMemo(() => {
    if (communityFilter === "all") return communityReports;
    return communityReports.filter((report) => report.category === communityFilter);
  }, [communityFilter, communityReports]);

  const handleChange = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (!isFormModalOpen || typeof document === "undefined") return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsFormModalOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isFormModalOpen]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    if (!formState.title.trim() || !formState.location.trim() || !formState.description.trim()) {
      setFormError("Add a title, location, and clear description before submitting.");
      return;
    }

    setIsSubmitting(true);
    const result = await submitIssueReport({
      ...formState,
      title: formState.title.trim(),
      location: formState.location.trim(),
      description: formState.description.trim(),
      officeDestinations: CATEGORY_OFFICE_MAP[formState.category] || []
    });
    setIsSubmitting(false);

    if (!result?.success) {
      setFormError(result?.error || "Unable to submit your report right now.");
      return;
    }

    setFormState(INITIAL_FORM);
    setIsFormModalOpen(false);
    setSuccessMessage(
      formState.visibility === "public"
        ? "Report submitted and added to your list. It is also visible on the public board."
        : "Report submitted and saved to your private reports list."
    );
    setMyFilter("all");
  };

  return (
    <main className="main report-issue-page">
      <Helmet>
        <title>Report Issue | Howfar</title>
      </Helmet>

      <div className="report-page-head">
        <h1 className="page-head">Report Issue</h1>
        <button
          type="button"
          className="report-open-modal-btn"
          onClick={() => {
            setFormError("");
            setIsFormModalOpen(true);
          }}
        >
          <FaPlus />
          New report
        </button>
      </div>

      <div className="greeting report-page-greeting">
        <span>
          Raise a campus issue, track everything you have submitted, and public
          reports by other students.
        </span>
        {successMessage ? <span className="report-inline-success">{successMessage}</span> : null}
      </div>

      <hr />

      <section className="report-board-grid">
        <section className="report-panel report-my-panel">
          <div className="report-panel-head">
            <div>
              <h2>My submitted reports</h2>
              <p>Track all the issues you have already raised.</p>
            </div>
            <div className="filter-pills" aria-label="My report filters">
              {MY_REPORT_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={myFilter === filter.id ? "active" : ""}
                  onClick={() => setMyFilter(filter.id)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="report-list">
            {filteredMyReports.length === 0 ? (
              <div className="report-empty-state">
                <FaRegFileAlt />
                <p>No reports match this filter yet.</p>
              </div>
            ) : (
              filteredMyReports.map((report) => (
                <ReportCard key={report.id} report={report} mode="mine" />
              ))
            )}
          </div>
        </section>

        <section className="report-panel report-community-panel">
          <div className="report-panel-head">
            <div>
              <h2>Public reports from other students</h2>
              <p>See issues other students chose to share publicly.</p>
            </div>
            <div className="filter-pills" aria-label="Community report filters">
              {COMMUNITY_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={communityFilter === filter.id ? "active" : ""}
                  onClick={() => setCommunityFilter(filter.id)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="report-list">
            {filteredCommunityReports.length === 0 ? (
              <div className="report-empty-state">
                <FaUsers />
                <p>No public reports are available for this category right now.</p>
              </div>
            ) : (
              filteredCommunityReports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  mode="community"
                  canSupport
                  isSupported={report.supportedByIds?.includes(currentUserId)}
                  onToggleSupport={toggleIssueSupport}
                />
              ))
            )}
          </div>
        </section>

        <section className="report-panel report-guide-panel">
          <div className="report-panel-head">
            <div>
              <h2>How to make a useful report</h2>
              <p>Short, specific reports are easier to act on.</p>
            </div>
            <div className="report-reporting-as">
              <span>Reporting as</span>
              <strong>{currentUserName}</strong>
            </div>
          </div>

          <div className="report-guidance-list">
            <article className="guidance-item">
              <span className="guidance-icon"><FaMapMarkerAlt /></span>
              <div>
                <strong>Pin the exact location</strong>
                <p>Name the hall, office, block, or page where the issue happened.</p>
              </div>
            </article>
            <article className="guidance-item">
              <span className="guidance-icon"><FaExclamationCircle /></span>
              <div>
                <strong>Describe the impact</strong>
                <p>Explain how the issue affects class, safety, payment, or student life.</p>
              </div>
            </article>
            <article className="guidance-item">
              <span className="guidance-icon"><FaCheckCircle /></span>
              <div>
                <strong>Choose visibility intentionally</strong>
                <p>Use public when the issue could help other students avoid the same problem.</p>
              </div>
            </article>
          </div>
        </section>
      </section>

      {isFormModalOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="report-modal-overlay"
              onClick={() => setIsFormModalOpen(false)}
            >
              <div
                className="report-modal"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="report-modal-header">
                  <div>
                    <p className="report-modal-kicker">New issue report</p>
                    <h2>Submit a new report</h2>
                    <p>Describe the issue clearly so the right team can respond quickly.</p>
                  </div>
                  <button
                    type="button"
                    className="report-modal-close"
                    onClick={() => setIsFormModalOpen(false)}
                    aria-label="Close report form"
                  >
                    <FaTimes />
                  </button>
                </div>

                <form className="report-form" onSubmit={handleSubmit}>
                  <label className="report-field">
                    <span>Issue title</span>
                    <input
                      type="text"
                      value={formState.title}
                      onChange={(event) => handleChange("title", event.target.value)}
                      placeholder="Example: Broken projector in lecture hall"
                    />
                  </label>

                  <div className="report-form-row">
                    <label className="report-field">
                      <span>Category</span>
                      <select
                        value={formState.category}
                        onChange={(event) => handleChange("category", event.target.value)}
                      >
                        {CATEGORY_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="report-field">
                      <span>Priority</span>
                      <select
                        value={formState.priority}
                        onChange={(event) => handleChange("priority", event.target.value)}
                      >
                        {PRIORITY_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="report-field">
                    <span>Location</span>
                    <input
                      type="text"
                      value={formState.location}
                      onChange={(event) => handleChange("location", event.target.value)}
                      placeholder="Example: Main library, hostel block C, student portal"
                    />
                  </label>

                  <div className="report-field">
                    <span>Visibility</span>
                    <div className="visibility-toggle" role="group" aria-label="Report visibility">
                      <button
                        type="button"
                        className={formState.visibility === "private" ? "active" : ""}
                        onClick={() => handleChange("visibility", "private")}
                      >
                        <FaLock />
                        Private
                      </button>
                      <button
                        type="button"
                        className={formState.visibility === "public" ? "active" : ""}
                        onClick={() => handleChange("visibility", "public")}
                      >
                        <FaGlobeAfrica />
                        Public
                      </button>
                    </div>
                    <small className="field-help">
                      Private reports stay in your list only. Public reports also appear on the
                      community board for other students.
                    </small>
                  </div>

                  <label className="report-field">
                    <span>Description</span>
                    <textarea
                      rows="5"
                      value={formState.description}
                      onChange={(event) => handleChange("description", event.target.value)}
                      placeholder="What happened, where did it happen, and what should be checked?"
                    />
                  </label>

                  {formError ? <p className="form-message error">{formError}</p> : null}

                  <div className="report-modal-actions">
                    <button
                      type="button"
                      className="report-modal-secondary-btn"
                      onClick={() => setIsFormModalOpen(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="report-submit-btn" disabled={isSubmitting}>
                      <FaPaperPlane />
                      {isSubmitting ? "Submitting..." : "Submit report"}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )
        : null}
    </main>
  );
}
