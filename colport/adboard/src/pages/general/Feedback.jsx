import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import {
  PiCalendarBlank,
  PiCheckCircle,
  PiClockCountdown,
  PiFlagPennant,
  PiGraduationCap,
  PiMagnifyingGlass,
  PiTray,
  PiUserCircle,
  PiUsersThree,
  PiWarningCircle,
  PiX
} from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import "../MvpPages.css";
import "../GeneralModules.css";
import "./Feedback.css";

const INITIAL_ISSUES = [
  {
    id: "ISS-2026-014",
    status: "received",
    urgency: "critical",
    visibility: "private",
    title: "Burst pipe flooding the ground floor near Hall C",
    message: "Water has been spilling across the ground-floor corridor since early morning and students cannot pass without stepping into it.",
    category: "Water supply",
    location: "Hall C ground floor corridor",
    reporter: "Ama Osei",
    audienceLabel: "Level 100",
    submittedAt: "2026-04-18T09:10:00"
  },
  {
    id: "ISS-2026-013",
    status: "under-review",
    urgency: "urgent",
    visibility: "private",
    title: "Broken desks making Lecture Hall 4 unusable on one side",
    message: "Several desks on the left side of the hall are detached and students are crowding the remaining seats during afternoon lectures.",
    category: "Classroom furniture",
    location: "Lecture Hall 4",
    reporter: "Michael Adjei",
    audienceLabel: "Level 400",
    submittedAt: "2026-04-17T14:25:00"
  },
  {
    id: "ISS-2026-012",
    status: "resolved",
    urgency: "normal",
    visibility: "public",
    title: "Walkway lights near the old block were off at night",
    message: "The path between the old lecture block and the hostel lane was too dark after evening studies until maintenance replaced the bulbs.",
    category: "Lighting",
    location: "Old block walkway",
    reporter: "Kwame Asare",
    audienceLabel: "Level 200",
    supports: 18,
    submittedAt: "2026-04-16T08:40:00"
  },
  {
    id: "ISS-2026-011",
    status: "received",
    urgency: "urgent",
    visibility: "private",
    title: "Hostel washroom door lock has broken off",
    message: "The main washroom door no longer locks properly and students have been forcing it shut with a bucket at night.",
    category: "Hostel maintenance",
    location: "Essah Hall washroom",
    reporter: "Yaw Frimpong",
    audienceLabel: "Level 300",
    submittedAt: "2026-04-15T16:05:00"
  },
  {
    id: "ISS-2026-010",
    status: "resolved",
    urgency: "urgent",
    visibility: "public",
    title: "Overflowing waste skip behind the cafeteria",
    message: "Waste was piling around the skip and spilling onto the back path before the sanitation team cleared it out.",
    category: "Sanitation",
    location: "Cafeteria rear path",
    reporter: "Kojo Adjei",
    audienceLabel: "Level 200",
    supports: 9,
    submittedAt: "2026-04-14T11:35:00"
  },
  {
    id: "ISS-2026-009",
    status: "under-review",
    urgency: "normal",
    visibility: "public",
    title: "Reading room fans are not working during afternoon hours",
    message: "The room becomes too hot for students to stay long because none of the ceiling fans on the inner side are turning.",
    category: "Library facility",
    location: "Main library reading room",
    reporter: "Patience Aidoo",
    audienceLabel: "Level 400",
    supports: 14,
    submittedAt: "2026-04-13T10:20:00"
  },
  {
    id: "ISS-2026-008",
    status: "received",
    urgency: "normal",
    visibility: "public",
    title: "Loose paving stones causing trips near the chapel turn",
    message: "Students keep stumbling on the uneven stones around the bend, especially when it rains and the surface gets slippery.",
    category: "Walkway safety",
    location: "Chapel turn",
    reporter: "Martha Biney",
    audienceLabel: "Level 200",
    supports: 27,
    submittedAt: "2026-04-12T13:55:00"
  },
  {
    id: "ISS-2026-007",
    status: "resolved",
    urgency: "critical",
    visibility: "public",
    title: "Power outage affecting evening study area sockets",
    message: "The socket bank at the study shed stopped supplying power during peak study hours until the line was restored.",
    category: "Electricity",
    location: "Central study shed",
    reporter: "Efua Owusu",
    audienceLabel: "Level 300",
    supports: 21,
    submittedAt: "2026-04-11T07:50:00"
  }
];

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
};

const formatIssueStatus = (value) =>
  value === "under-review" ? "Under review" : value.charAt(0).toUpperCase() + value.slice(1);

const formatUrgencyLabel = (value) => value.charAt(0).toUpperCase() + value.slice(1);

export default function Feedback() {
  const [issues, setIssues] = useState(INITIAL_ISSUES);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
  const [selectedIssue, setSelectedIssue] = useState(null);

  const issueCounts = useMemo(
    () => ({
      received: issues.filter((item) => item.status === "received").length,
      underReview: issues.filter((item) => item.status === "under-review").length,
      resolved: issues.filter((item) => item.status === "resolved").length
    }),
    [issues]
  );

  const totalIssues = issues.length;

  const statCards = [
    { key: "all", label: "Total", value: totalIssues, icon: <PiFlagPennant />, tone: "total" },
    { key: "received", label: "Received", value: issueCounts.received, icon: <PiTray />, tone: "warning" },
    { key: "under-review", label: "Under Review", value: issueCounts.underReview, icon: <PiClockCountdown />, tone: "info" },
    { key: "resolved", label: "Resolved", value: issueCounts.resolved, icon: <PiCheckCircle />, tone: "success" }
  ];

  const filteredIssues = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();

    return issues.filter((item) => {
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesUrgency = urgencyFilter === "all" || item.urgency === urgencyFilter;
      const matchesSearch =
        !term ||
        [
          item.id,
          item.title,
          item.message,
          item.category,
          item.location,
          item.reporter,
          item.visibility,
          item.audienceLabel
        ]
          .join(" ")
          .toLowerCase()
          .includes(term);

      return matchesStatus && matchesUrgency && matchesSearch;
    });
  }, [issues, searchQuery, statusFilter, urgencyFilter]);

  const issuesSectionHeading = searchQuery.trim()
    ? "Matched items"
    : ({
        all: "Total issues",
        received: "Received issues",
        "under-review": "Issues under review",
        resolved: "Resolved issues",
      }[statusFilter] || "Total issues");

  useEffect(() => {
    if (!selectedIssue || typeof document === "undefined") return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedIssue(null);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [selectedIssue]);

  const syncIssueUpdate = (issueId, updater) => {
    setIssues((current) => current.map((item) => (item.id === issueId ? updater(item) : item)));
    setSelectedIssue((current) => (current?.id === issueId ? updater(current) : current));
  };

  const moveIssueToReview = () => {
    if (!selectedIssue?.id) return;
    syncIssueUpdate(selectedIssue.id, (item) => ({ ...item, status: "under-review" }));
  };

  const markIssueResolved = () => {
    if (!selectedIssue?.id) return;
    syncIssueUpdate(selectedIssue.id, (item) => ({ ...item, status: "resolved" }));
  };

  const issueDetailActions =
    selectedIssue?.status === "received"
      ? [
          { label: "Start review", className: "btn btn-outline", onClick: moveIssueToReview },
          { label: "Mark resolved", className: "btn btn-primary", onClick: markIssueResolved }
        ]
      : selectedIssue?.status === "under-review"
        ? [{ label: "Mark resolved", className: "btn btn-primary", onClick: markIssueResolved }]
        : [];

  return (
    <main>
      <Helmet>
        <title>Reported Issues | Adboard</title>
      </Helmet>

      <div className="general-module-page-shell issues-page-shell">
        <PageHeader
          title="Reported Issues"
          subtitle="Review incoming issue reports, route them to the right office, and keep the handling trail visible."
        />

        <section className="issues-stats-grid" aria-label="Reported issues status overview">
          {statCards.map((card) => (
            <button
              key={card.key}
              type="button"
              className={`issues-stat-card tone-${card.tone}${statusFilter === card.key ? " active" : ""}`}
              onClick={() => setStatusFilter(card.key)}
            >
              <span className="issues-stat-icon">{card.icon}</span>
              <span className="issues-stat-copy">
                <span className="issues-stat-label">{card.label}</span>
                <strong className="issues-stat-value">{card.value}</strong>
              </span>
            </button>
          ))}
        </section>

        <section className="issues-filter-strip" aria-label="Reported issues filters">
          <label className="issues-search-box">
            <PiMagnifyingGlass />
            <input
              type="search"
              placeholder="Search reported issues"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </label>

          <select
            className="mvp-select issues-filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">Status</option>
            <option value="received">Received</option>
            <option value="under-review">Under review</option>
            <option value="resolved">Resolved</option>
          </select>

          <select
            className="mvp-select issues-filter-select"
            value={urgencyFilter}
            onChange={(event) => setUrgencyFilter(event.target.value)}
          >
            <option value="all">Urgency</option>
            <option value="normal">Normal</option>
            <option value="urgent">Urgent</option>
            <option value="critical">Critical</option>
          </select>
        </section>

        <div className="issues-section-heading">
          <h2>{issuesSectionHeading}</h2>
        </div>

        {filteredIssues.length > 0 ? (
          <section className="issues-item-list" aria-label={issuesSectionHeading}>
            {filteredIssues.map((item) => (
              <article
                key={item.id}
                className={`issues-record issues-record-trigger status-${item.status} urgency-${item.urgency}`}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedIssue(item)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedIssue(item);
                  }
                }}
              >
                <div className="issues-record-top">
                  <div className="issues-record-kicker">
                    <span className="issues-record-reference">{item.id}</span>
                    <span className={`issues-record-visibility visibility-${item.visibility || "private"}`}>
                      {(item.visibility || "private").charAt(0).toUpperCase() + (item.visibility || "private").slice(1)}
                    </span>
                  </div>
                  <span className={`issues-record-status status-${item.status}`}>{formatIssueStatus(item.status)}</span>
                </div>

                <div className="issues-record-main">
                  <h3>{item.title}</h3>
                </div>

                <p className="issues-record-message">{item.message}</p>

                <div className="issues-record-tag-list">
                  <span className={`issues-record-urgency urgency-${item.urgency}`}>
                    <PiWarningCircle />
                    <span>{formatUrgencyLabel(item.urgency)}</span>
                  </span>
                  <span className="issues-record-tag issues-record-tag-location">
                    <PiFlagPennant />
                    <span>{item.location}</span>
                  </span>
                  <span className="issues-record-tag issues-record-tag-category">
                    <span>{item.category}</span>
                  </span>
                </div>

                <div className="issues-record-supplement">
                  <div className="issues-record-divider" aria-hidden="true" />

                  <div className="issues-record-meta">
                    <span className="issues-record-meta-pill">
                      <PiUserCircle className="issues-record-meta-icon" />
                      <span className="issues-record-meta-value">{item.reporter}</span>
                    </span>
                    <span className="issues-record-meta-pill issues-record-meta-pill-level">
                      <PiGraduationCap className="issues-record-meta-icon" />
                      <span className="issues-record-meta-value">{item.audienceLabel}</span>
                    </span>
                    {item.visibility === "public" ? (
                      <span className="issues-record-meta-pill issues-record-meta-pill-supports">
                        <PiUsersThree className="issues-record-meta-icon" />
                        <span className="issues-record-meta-value">{item.supports || 0} supports</span>
                      </span>
                    ) : null}
                    <span className="issues-record-meta-pill">
                      <PiCalendarBlank className="issues-record-meta-icon" />
                      <span className="issues-record-meta-value">{formatDateTime(item.submittedAt)}</span>
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <div className="issues-empty-state">
            <h3>No reported issues found</h3>
            <p>Adjust the filters or search term to view matching issues.</p>
          </div>
        )}
      </div>

      {selectedIssue ? (
        <div className="issues-detail-overlay" onClick={() => setSelectedIssue(null)}>
          <div
            className={`issues-detail-modal status-${selectedIssue.status}`}
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="issues-detail-head">
              <div className="issues-detail-head-main">
                <div className="issues-detail-topline">
                  <div className="issues-record-kicker issues-detail-kicker">
                    <span className={`issues-record-status status-${selectedIssue.status}`}>
                      {formatIssueStatus(selectedIssue.status)}
                    </span>
                    <span className={`issues-record-visibility visibility-${selectedIssue.visibility || "private"}`}>
                      {(selectedIssue.visibility || "private").charAt(0).toUpperCase() +
                        (selectedIssue.visibility || "private").slice(1)}
                    </span>
                    <span className="issues-record-reference">{selectedIssue.id}</span>
                  </div>
                </div>
                <h3>{selectedIssue.title}</h3>
              </div>
              <button
                type="button"
                className="issues-detail-close"
                onClick={() => setSelectedIssue(null)}
                aria-label="Close issue details"
              >
                <PiX />
              </button>
            </div>

            <div className="issues-detail-summary">
              <div className="issues-detail-summary-item">
                <span>Urgency</span>
                <strong>{formatUrgencyLabel(selectedIssue.urgency)}</strong>
              </div>
              <div className="issues-detail-summary-item">
                <span>Location</span>
                <strong>{selectedIssue.location}</strong>
              </div>
              <div className="issues-detail-summary-item">
                <span>Category</span>
                <strong>{selectedIssue.category}</strong>
              </div>
              <div className="issues-detail-summary-item">
                <span>Reported by</span>
                <strong>{selectedIssue.reporter}</strong>
              </div>
              <div className="issues-detail-summary-item">
                <span>Level</span>
                <strong>{selectedIssue.audienceLabel}</strong>
              </div>
              <div className="issues-detail-summary-item">
                <span>Submitted</span>
                <strong>{formatDateTime(selectedIssue.submittedAt)}</strong>
              </div>
            </div>

            <section className="issues-detail-section issues-detail-copy">
              <span className="issues-detail-section-label">Issue description</span>
              <p>{selectedIssue.message}</p>
            </section>

            <div className="issues-detail-footer">
              {issueDetailActions.map((action) => (
                <button key={action.label} type="button" className={action.className} onClick={action.onClick}>
                  {action.label}
                </button>
              ))}
              <button type="button" className="btn btn-outline" onClick={() => setSelectedIssue(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
