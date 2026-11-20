import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet";
import {
  PiBroadcast,
  PiCalendarBlank,
  PiCheckCircle,
  PiEye,
  PiMagnifyingGlass,
  PiMegaphone,
  PiNotePencil,
  PiPaperclip,
  PiPlus,
  PiUsersThree,
  PiX
} from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import "../MvpPages.css";
import "../GeneralModules.css";
import "./Announcements.css";

const INITIAL_ANNOUNCEMENTS = [
  {
    id: "ann-001",
    status: "published",
    title: "Semester registration closes Friday",
    message:
      "All continuing students must complete course registration and fee confirmation before Friday to avoid timetable lockouts.",
    attachments: ["Registration guide.pdf", "Fee checklist.xlsx"],
    audience: "students",
    audienceLabel: "Students",
    draftedAt: "2026-03-18T09:15:00",
    publishedAt: "2026-03-19T08:30:00",
    metrics: { reached: 1280, views: 1014, reads: 764 },
  },
  {
    id: "ann-002",
    status: "scheduled",
    title: "Payroll submission window for administrative units",
    message:
      "Administrative staff should submit overtime and allowance sheets before the payroll window closes next week.",
    attachments: ["Payroll submission memo.docx"],
    audience: "admin-staff",
    audienceLabel: "Admin staff",
    draftedAt: "2026-03-23T14:10:00",
    scheduledFor: "2026-04-03T07:45:00",
  },
  {
    id: "ann-003",
    status: "drafts",
    title: "Mid-semester assessment notice for academic staff",
    message:
      "Draft notice outlining moderation deadlines, grade entry windows, and faculty review checkpoints for lecturers.",
    attachments: ["Assessment calendar.pdf", "Moderation template.docx"],
    audience: "academic-staff",
    audienceLabel: "Academic staff",
    draftedAt: "2026-03-27T11:05:00",
  },
  {
    id: "ann-004",
    status: "published",
    title: "Hostel maintenance advisory for Unity Hall residents",
    message:
      "Water supply maintenance will affect selected wings in Unity Hall and nearby blocks between 10am and 2pm tomorrow.",
    attachments: ["Maintenance schedule.pdf"],
    audience: "students",
    audienceLabel: "Students",
    draftedAt: "2026-03-24T16:20:00",
    publishedAt: "2026-03-25T06:40:00",
    metrics: { reached: 840, views: 692, reads: 538 },
  },
  {
    id: "ann-005",
    status: "scheduled",
    title: "Faculty meeting reminder for teaching staff",
    message:
      "Scheduled reminder for teaching staff on the upcoming faculty meeting covering curriculum delivery and assessment reporting.",
    attachments: ["Meeting agenda.pdf", "Faculty attendance list.xlsx"],
    audience: "academic-staff",
    audienceLabel: "Academic staff",
    draftedAt: "2026-03-29T10:00:00",
    scheduledFor: "2026-04-02T08:00:00",
  },
];

const STAFF_TARGET_OPTIONS = [
  { value: "all-staff", label: "All staff" },
  { value: "admin-staff", label: "Admin staff" },
  { value: "academic-staff", label: "Academic staff" },
];

const STUDENT_LEVEL_OPTIONS = ["100", "200", "300", "400"];
const STUDENT_HALL_OPTIONS = ["Aboabo", "Essah", "Obiri", "Quayson"];
const STUDENT_DEPARTMENT_OPTIONS = ["Education", "Science", "Maths & ICT", "Languages", "Social Sciences", "Creative Arts", "Vocational"];
const STUDENT_GENDER_OPTIONS = ["Male", "Female"];

const formatDateTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatAnnouncementStatus = (value) =>
  value === "drafts" ? "Draft" : value.charAt(0).toUpperCase() + value.slice(1);

const createEmptyAnnouncementForm = () => ({
  title: "",
  message: "",
  audienceScope: "students",
  staffTarget: "all-staff",
  level: "",
  hall: "",
  department: "",
  gender: "",
  attachments: []
});

const createAnnouncementFormFromItem = (item, { duplicate = false } = {}) => ({
  title: duplicate ? `${item.title} (copy)` : item.title || "",
  message: item.message || "",
  audienceScope: item.audience === "students" ? "students" : "staff",
  staffTarget: item.audience !== "students" ? item.audience || "all-staff" : "all-staff",
  level: "",
  hall: "",
  department: "",
  gender: "",
  attachments: Array.isArray(item.attachments) ? item.attachments.map((name) => ({ name })) : []
});

const resolveAnnouncementAudienceLabel = (audience) =>
  ({
    students: "Students",
    "all-staff": "All staff",
    "admin-staff": "Admin staff",
    "academic-staff": "Academic staff"
  }[audience] || "Students");

export default function Announcements() {
  const fileInputRef = useRef(null);
  const [announcements, setAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [audienceFilter, setAudienceFilter] = useState("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [composerMode, setComposerMode] = useState("create");
  const [editingAnnouncementId, setEditingAnnouncementId] = useState(null);
  const [announcementPendingDelete, setAnnouncementPendingDelete] = useState(null);
  const [announcementForm, setAnnouncementForm] = useState(createEmptyAnnouncementForm);

  const announcementCounts = useMemo(
    () =>
      announcements.reduce(
        (acc, item) => {
          acc.total += 1;
          acc[item.status] += 1;
          return acc;
        },
        { total: 0, published: 0, scheduled: 0, drafts: 0 }
      ),
    [announcements]
  );

  const statCards = [
    { key: "all", label: "Total", value: announcementCounts.total, icon: <PiMegaphone />, tone: "total" },
    { key: "published", label: "Published", value: announcementCounts.published, icon: <PiCheckCircle />, tone: "success" },
    { key: "scheduled", label: "Scheduled", value: announcementCounts.scheduled, icon: <PiCalendarBlank />, tone: "info" },
    { key: "drafts", label: "Drafts", value: announcementCounts.drafts, icon: <PiNotePencil />, tone: "warning" },
  ];

  const announcementSectionHeading = searchQuery.trim()
    ? "Matched items"
    : ({
        all: "Total announcements",
        published: "Published announcements",
        scheduled: "Scheduled announcements",
        drafts: "Draft announcements",
      }[statusFilter] || "Total announcements");

  const filteredAnnouncements = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return announcements.filter((item) => {
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesAudience = audienceFilter === "all" || item.audience === audienceFilter;
      const matchesQuery =
        !normalizedQuery ||
        [
          item.title,
          item.message,
          item.audienceLabel,
          item.attachments.join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);

      return matchesStatus && matchesAudience && matchesQuery;
    });
  }, [announcements, audienceFilter, searchQuery, statusFilter]);

  useEffect(() => {
    if ((!isCreateModalOpen && !selectedAnnouncement && !announcementPendingDelete) || typeof document === "undefined") {
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setAnnouncementPendingDelete(null);
        setSelectedAnnouncement(null);
        setIsCreateModalOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [announcementPendingDelete, isCreateModalOpen, selectedAnnouncement]);

  const updateForm = (field, value) => {
    setAnnouncementForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAttachmentChange = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setAnnouncementForm((prev) => ({
      ...prev,
      attachments: [...prev.attachments, ...files].slice(0, 6),
    }));

    event.target.value = "";
  };

  const removeAttachment = (indexToRemove) => {
    setAnnouncementForm((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((_, index) => index !== indexToRemove),
    }));
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setComposerMode("create");
    setEditingAnnouncementId(null);
    setAnnouncementForm(createEmptyAnnouncementForm());
  };

  const closeAnnouncementDetail = () => {
    setSelectedAnnouncement(null);
  };

  const openAnnouncementComposer = (nextForm, nextEditingId = null, nextMode = "create") => {
    setAnnouncementPendingDelete(null);
    setSelectedAnnouncement(null);
    setComposerMode(nextMode);
    setEditingAnnouncementId(nextEditingId);
    setAnnouncementForm(nextForm);
    setIsCreateModalOpen(true);
  };

  const syncAnnouncementUpdate = (announcementId, updater) => {
    setAnnouncements((current) => current.map((item) => (item.id === announcementId ? updater(item) : item)));
    setSelectedAnnouncement((current) => (current?.id === announcementId ? updater(current) : current));
  };

  const publishAnnouncementNow = () => {
    if (!selectedAnnouncement?.id) return;

    const nowIso = new Date().toISOString();
    syncAnnouncementUpdate(selectedAnnouncement.id, (item) => ({
      ...item,
      status: "published",
      draftedAt: item.draftedAt || nowIso,
      publishedAt: nowIso,
      scheduledFor: undefined,
      metrics: item.metrics || { reached: 0, views: 0, reads: 0 }
    }));
  };

  const duplicateAnnouncement = () => {
    if (!selectedAnnouncement) return;
    openAnnouncementComposer(createAnnouncementFormFromItem(selectedAnnouncement, { duplicate: true }), null, "edit");
  };

  const editSelectedAnnouncement = () => {
    if (!selectedAnnouncement) return;
    openAnnouncementComposer(createAnnouncementFormFromItem(selectedAnnouncement), selectedAnnouncement.id, "edit");
  };

  const requestAnnouncementDelete = () => {
    if (!selectedAnnouncement) return;
    setAnnouncementPendingDelete(selectedAnnouncement);
  };

  const confirmAnnouncementDelete = () => {
    if (!announcementPendingDelete?.id) return;
    setAnnouncements((current) => current.filter((item) => item.id !== announcementPendingDelete.id));
    setAnnouncementPendingDelete(null);
    setSelectedAnnouncement(null);
  };

  const saveAnnouncementForm = (nextStatus) => {
    const normalizedTitle = announcementForm.title.trim();
    const normalizedMessage = announcementForm.message.trim();
    if (!normalizedTitle || !normalizedMessage) {
      closeCreateModal();
      return;
    }

    const audience =
      announcementForm.audienceScope === "students" ? "students" : announcementForm.staffTarget || "all-staff";
    const nowIso = new Date().toISOString();
    const scheduledFor = nextStatus === "scheduled"
      ? (() => {
          const nextMorning = new Date();
          nextMorning.setDate(nextMorning.getDate() + 1);
          nextMorning.setHours(8, 0, 0, 0);
          return nextMorning.toISOString();
        })()
      : undefined;

    const nextAnnouncement = {
      id: editingAnnouncementId || `ann-${Date.now()}`,
      status: nextStatus,
      title: normalizedTitle,
      message: normalizedMessage,
      attachments: announcementForm.attachments.map((file) => file.name || String(file)),
      audience,
      audienceLabel: resolveAnnouncementAudienceLabel(audience),
      draftedAt:
        announcements.find((item) => item.id === editingAnnouncementId)?.draftedAt || nowIso,
      scheduledFor: nextStatus === "scheduled" ? scheduledFor : undefined,
      publishedAt: nextStatus === "published" ? nowIso : undefined,
      metrics:
        nextStatus === "published"
          ? announcements.find((item) => item.id === editingAnnouncementId)?.metrics || { reached: 0, views: 0, reads: 0 }
          : undefined
    };

    setAnnouncements((current) => {
      if (editingAnnouncementId) {
        return current.map((item) => (item.id === editingAnnouncementId ? nextAnnouncement : item));
      }
      return [nextAnnouncement, ...current];
    });

    closeCreateModal();
  };

  const announcementDetailActions =
    selectedAnnouncement?.status === "drafts"
      ? [
          { label: "Delete", className: "btn btn-outline danger", onClick: requestAnnouncementDelete },
          { label: "Edit", className: "btn btn-outline", onClick: editSelectedAnnouncement },
          { label: "Publish", className: "btn btn-primary", onClick: publishAnnouncementNow }
        ]
      : selectedAnnouncement?.status === "scheduled"
        ? [
            { label: "Delete", className: "btn btn-outline danger", onClick: requestAnnouncementDelete },
            { label: "Edit", className: "btn btn-outline", onClick: editSelectedAnnouncement },
            { label: "Publish now", className: "btn btn-primary", onClick: publishAnnouncementNow }
          ]
        : selectedAnnouncement?.status === "published"
          ? [{ label: "Duplicate", className: "btn btn-primary", onClick: duplicateAnnouncement }]
          : [];

  return (
    <main>
      <Helmet>
        <title>Announcements | Adboard</title>
      </Helmet>

      <div className="general-module-page-shell announcement-page-shell">
        <PageHeader
          title="Announcements"
          subtitle="Publish verified notices with clear targeting, scheduling, and delivery visibility."
          actions={(
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => openAnnouncementComposer(createEmptyAnnouncementForm())}
            >
              <PiPlus /> New Announcement
            </button>
          )}
        />

        <section className="announcement-stats-grid" aria-label="Announcement status overview">
          {statCards.map((card) => (
            <button
              key={card.key}
              type="button"
              className={`announcement-stat-card tone-${card.tone}${statusFilter === card.key ? " active" : ""}`}
              onClick={() => setStatusFilter(card.key)}
            >
              <span className="announcement-stat-icon">{card.icon}</span>
              <span className="announcement-stat-copy">
                <span className="announcement-stat-label">{card.label}</span>
                <strong className="announcement-stat-value">{card.value}</strong>
              </span>
            </button>
          ))}
        </section>

        <section className="announcement-filter-strip" aria-label="Announcement filters">
          <label className="announcement-search-box">
            <PiMagnifyingGlass />
            <input
              type="search"
              placeholder="Search announcements"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </label>

          <select
            className="mvp-select announcement-filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">Status</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
            <option value="drafts">Drafts</option>
          </select>

          <select
            className="mvp-select announcement-filter-select"
            value={audienceFilter}
            onChange={(event) => setAudienceFilter(event.target.value)}
          >
            <option value="all">Audience</option>
            <option value="students">Students</option>
            <option value="admin-staff">Admin staff</option>
            <option value="academic-staff">Academic staff</option>
          </select>
        </section>

        <div className="announcement-section-heading">
          <h2>{announcementSectionHeading}</h2>
        </div>

        {filteredAnnouncements.length > 0 ? (
          <section className="announcement-item-list" aria-label={announcementSectionHeading}>
            {filteredAnnouncements.map((item) => {
              const readRate = item.metrics
                ? `${Math.round((item.metrics.reads / Math.max(item.metrics.views, 1)) * 100)}%`
                : null;

              return (
                <article
                  key={item.id}
                  className={`announcement-record announcement-record-trigger status-${item.status}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedAnnouncement(item)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedAnnouncement(item);
                    }
                  }}
                >
                  <div className="announcement-record-top">
                    <div className="announcement-record-main">
                      <h3>{item.title}</h3>
                    </div>
                    <span className={`announcement-record-status status-${item.status}`}>
                      {formatAnnouncementStatus(item.status)}
                    </span>
                  </div>

                  <p className="announcement-record-message">{item.message}</p>

                  <div className="announcement-record-attachments">
                    <div className="announcement-record-attachment-list">
                      {item.attachments.map((attachment) => (
                        <span key={attachment} className="announcement-record-attachment-chip">
                          <PiPaperclip />
                          <span>{attachment}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="announcement-record-supplement">
                    <div className="announcement-record-divider" aria-hidden="true" />

                    {item.status === "published" && item.metrics ? (
                      <>
                        <div className="announcement-record-metrics">
                          <div className="announcement-record-metric">
                            <span><PiBroadcast /> Reached</span>
                            <strong>{item.metrics.reached}</strong>
                          </div>
                          <div className="announcement-record-metric">
                            <span><PiEye /> Views</span>
                            <strong>{item.metrics.views}</strong>
                          </div>
                          <div className="announcement-record-metric">
                            <span><PiCheckCircle /> Reads</span>
                            <strong>{item.metrics.reads}</strong>
                          </div>
                          <div className="announcement-record-metric">
                            <span>Read rate</span>
                            <strong>{readRate}</strong>
                          </div>
                        </div>
                        <div className="announcement-record-divider announcement-record-divider-secondary" aria-hidden="true" />
                      </>
                    ) : null}

                    <div className="announcement-record-meta">
                      <span className="announcement-record-meta-pill">
                        <PiCalendarBlank className="announcement-record-meta-icon" />
                        <span className="announcement-record-meta-value">{formatDateTime(item.draftedAt)}</span>
                      </span>
                      <span className="announcement-record-meta-pill">
                        <PiUsersThree className="announcement-record-meta-icon" />
                        <span className="announcement-record-meta-value">{item.audienceLabel}</span>
                      </span>
                      {item.status === "published" ? (
                        <span className="announcement-record-meta-pill">
                          <PiMegaphone className="announcement-record-meta-icon" />
                          <span className="announcement-record-meta-value">{formatDateTime(item.publishedAt)}</span>
                        </span>
                      ) : item.status === "scheduled" ? (
                        <span className="announcement-record-meta-pill">
                          <PiCalendarBlank className="announcement-record-meta-icon" />
                          <span className="announcement-record-meta-value">{formatDateTime(item.scheduledFor)}</span>
                        </span>
                      ) : (
                        <span className="announcement-record-meta-pill">
                          <PiNotePencil className="announcement-record-meta-icon" />
                          <span className="announcement-record-meta-value">Not published</span>
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <div className="announcement-empty-state">
            <h3>No announcements found</h3>
            <p>Adjust the filters or search term to view matching announcements.</p>
          </div>
        )}
      </div>

      {selectedAnnouncement ? (
        <div className="announcement-detail-overlay" onClick={closeAnnouncementDetail}>
          <div
            className={`announcement-detail-modal status-${selectedAnnouncement.status}`}
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="announcement-detail-head">
              <div className="announcement-detail-head-main">
                <div className="announcement-detail-topline">
                  <span className={`announcement-record-status status-${selectedAnnouncement.status}`}>
                    {formatAnnouncementStatus(selectedAnnouncement.status)}
                  </span>
                </div>
                <h3>{selectedAnnouncement.title}</h3>
              </div>
              <button
                type="button"
                className="announcement-modal-close"
                onClick={closeAnnouncementDetail}
                aria-label="Close announcement details"
              >
                <PiX />
              </button>
            </div>

            <div className="announcement-detail-summary">
              <div className="announcement-detail-summary-item">
                <span>Drafted</span>
                <strong>{formatDateTime(selectedAnnouncement.draftedAt)}</strong>
              </div>
              <div className="announcement-detail-summary-item">
                <span>Audience</span>
                <strong>{selectedAnnouncement.audienceLabel}</strong>
              </div>
              <div className="announcement-detail-summary-item">
                <span>{selectedAnnouncement.status === "published" ? "Published" : selectedAnnouncement.status === "scheduled" ? "Scheduled" : "Status"}</span>
                <strong>
                  {selectedAnnouncement.status === "published"
                    ? formatDateTime(selectedAnnouncement.publishedAt)
                    : selectedAnnouncement.status === "scheduled"
                      ? formatDateTime(selectedAnnouncement.scheduledFor)
                      : "Not published"}
                </strong>
              </div>
            </div>

            {selectedAnnouncement.status === "published" && selectedAnnouncement.metrics ? (
              <div className="announcement-detail-summary announcement-detail-summary-engagement">
                <div className="announcement-detail-summary-item">
                  <span>Reached</span>
                  <strong>{selectedAnnouncement.metrics.reached}</strong>
                </div>
                <div className="announcement-detail-summary-item">
                  <span>Views</span>
                  <strong>{selectedAnnouncement.metrics.views}</strong>
                </div>
                <div className="announcement-detail-summary-item">
                  <span>Reads</span>
                  <strong>{selectedAnnouncement.metrics.reads}</strong>
                </div>
                <div className="announcement-detail-summary-item">
                  <span>Read rate</span>
                  <strong>
                    {`${Math.round(
                      (selectedAnnouncement.metrics.reads / Math.max(selectedAnnouncement.metrics.views, 1)) * 100
                    )}%`}
                  </strong>
                </div>
              </div>
            ) : null}

            <section className="announcement-detail-section announcement-detail-copy">
              <span className="announcement-detail-section-label">Message</span>
              <p>{selectedAnnouncement.message}</p>
            </section>

            {selectedAnnouncement.attachments?.length ? (
              <section className="announcement-detail-section">
                <span className="announcement-detail-section-label">Attachments</span>
                <div className="announcement-detail-attachments">
                  {selectedAnnouncement.attachments.map((attachment) => (
                    <span key={attachment} className="announcement-detail-attachment">
                      <PiPaperclip />
                      <span>{attachment}</span>
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            <div className="announcement-detail-footer">
              {announcementDetailActions.map((action) => (
                <button key={action.label} type="button" className={action.className} onClick={action.onClick}>
                  {action.label}
                </button>
              ))}
              <button type="button" className="btn btn-outline" onClick={closeAnnouncementDetail}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {announcementPendingDelete ? (
        <div className="announcement-detail-overlay" onClick={() => setAnnouncementPendingDelete(null)}>
          <div
            className="announcement-confirm-modal"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="announcement-confirm-copy">
              <h3>Delete announcement?</h3>
              <p>
                This will remove <strong>{announcementPendingDelete.title}</strong> from the list.
              </p>
            </div>
            <div className="announcement-detail-footer">
              <button type="button" className="btn btn-outline" onClick={() => setAnnouncementPendingDelete(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-outline danger" onClick={confirmAnnouncementDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isCreateModalOpen ? (
        <div className="mvp-modal-overlay" onClick={closeCreateModal}>
          <div className="mvp-modal announcement-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="mvp-modal-head">
              <div className="announcement-modal-hero">
                <span className="announcement-modal-icon">
                  <PiMegaphone />
                </span>
                <div className="announcement-modal-main">
                  <h3>{composerMode === "create" ? "New Announcement" : "Edit Announcement"}</h3>
                </div>
              </div>
              <button type="button" className="announcement-modal-close" onClick={closeCreateModal} aria-label="Close form">
                <PiX />
              </button>
            </div>

            <div className="announcement-form-modal">
              <div className="mvp-modal-body">
                <section className="announcement-modal-section">
                  <div className="announcement-modal-section-head">
                    <h4>Announcement details</h4>
                  </div>

                  <label className="announcement-field">
                    <span>Title</span>
                    <input
                      className="mvp-input"
                      type="text"
                      placeholder="Enter announcement title"
                      value={announcementForm.title}
                      onChange={(event) => updateForm("title", event.target.value)}
                    />
                  </label>

                  <label className="announcement-field">
                    <span>Message content</span>
                    <textarea
                      className="mvp-textarea"
                      placeholder="Write the message content"
                      value={announcementForm.message}
                      onChange={(event) => updateForm("message", event.target.value)}
                    />
                  </label>
                </section>

                <section className="announcement-modal-section">
                  <div className="announcement-modal-section-head">
                    <h4>Attachments</h4>
                    <span className="announcement-attachment-count">
                      {announcementForm.attachments.length} attached
                    </span>
                  </div>

                  <div className="announcement-attachment-toolbar">
                    <button
                      type="button"
                      className="btn btn-outline announcement-attach-trigger"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <PiPaperclip /> Add attachments
                    </button>
                    <span className="announcement-attachment-hint">
                      Add documents or media that support this announcement.
                    </span>
                  </div>

                  <input
                    ref={fileInputRef}
                    className="announcement-file-input"
                    type="file"
                    multiple
                    onChange={handleAttachmentChange}
                  />

                  {announcementForm.attachments.length > 0 ? (
                    <div className="announcement-attachment-list">
                      {announcementForm.attachments.map((file, index) => (
                        <button
                          key={`${file.name}-${index}`}
                          type="button"
                          className="announcement-attachment-chip"
                          onClick={() => removeAttachment(index)}
                        >
                          <PiPaperclip />
                          <span>{file.name}</span>
                          <PiX />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </section>

                <section className="announcement-modal-section">
                  <div className="announcement-modal-section-head">
                    <h4>Audience targeting</h4>
                    <span className="announcement-modal-action-note">
                      <PiUsersThree /> Choose who should receive this announcement
                    </span>
                  </div>

                  <div className="audience-scope-switch" role="tablist" aria-label="Audience scope">
                    <button
                      type="button"
                      className={`audience-scope-btn${announcementForm.audienceScope === "students" ? " active" : ""}`}
                      onClick={() => updateForm("audienceScope", "students")}
                    >
                      Students
                    </button>
                    <button
                      type="button"
                      className={`audience-scope-btn${announcementForm.audienceScope === "staff" ? " active" : ""}`}
                      onClick={() => updateForm("audienceScope", "staff")}
                    >
                      Staff
                    </button>
                  </div>

                  {announcementForm.audienceScope === "staff" ? (
                    <div className="announcement-target-grid single">
                      <label className="announcement-field">
                        <span>Staff group</span>
                        <select
                          className="mvp-select"
                          value={announcementForm.staffTarget}
                          onChange={(event) => updateForm("staffTarget", event.target.value)}
                        >
                          {STAFF_TARGET_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ) : (
                    <div className="announcement-target-grid">
                      <label className="announcement-field">
                        <span>Level</span>
                        <select
                          className="mvp-select"
                          value={announcementForm.level}
                          onChange={(event) => updateForm("level", event.target.value)}
                        >
                          <option value="">All levels</option>
                          {STUDENT_LEVEL_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="announcement-field">
                        <span>Hall</span>
                        <select
                          className="mvp-select"
                          value={announcementForm.hall}
                          onChange={(event) => updateForm("hall", event.target.value)}
                        >
                          <option value="">All halls</option>
                          {STUDENT_HALL_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="announcement-field">
                        <span>Department</span>
                        <select
                          className="mvp-select"
                          value={announcementForm.department}
                          onChange={(event) => updateForm("department", event.target.value)}
                        >
                          <option value="">All departments</option>
                          {STUDENT_DEPARTMENT_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="announcement-field">
                        <span>Gender</span>
                        <select
                          className="mvp-select"
                          value={announcementForm.gender}
                          onChange={(event) => updateForm("gender", event.target.value)}
                        >
                          <option value="">All genders</option>
                          {STUDENT_GENDER_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}
                </section>
              </div>

              <div className="mvp-modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => saveAnnouncementForm("drafts")}>
                  Save draft
                </button>
                <button type="button" className="btn btn-outline announcement-schedule-btn" onClick={() => saveAnnouncementForm("scheduled")}>
                  Schedule
                </button>
                <button type="button" className="btn btn-primary" onClick={() => saveAnnouncementForm("published")}>
                  Publish
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
