import {
  PiCalendar,
  PiMapPin,
  PiNotebook,
  PiClock,
  PiPlus,
  PiNotePencil,
  PiTrash,
  PiX
} from "react-icons/pi";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import ConfirmModal from "../../components/ui/ConfirmModal";
import InfoModal from "../../components/ui/InfoModal";
import { api, safeRequest } from "../../lib/api";
import {
  buildTimeRange,
  deriveLectureStatuses,
  findScheduleConflict,
  formatScheduleConflictMessage,
  formatTimeRangeWithMeridiem,
  getDurationFromRange,
  getLectureStatusForPayload,
  isValidLectureTimeRange,
  splitTimeRange,
  toTimeInputValue
} from "./lectureTimeUtils";

const STAGE_ORDER = ["ongoing", "upcoming", "later", "following", "completed"];
const STAGE_LABELS = {
  ongoing: "Ongoing",
  upcoming: "Up Next",
  following: "Following",
  later: "Later",
  completed: "Completed"
};

const TYPE_LABELS = {
  "self-study": "Study",
  study: "Study",
  assignment: "Assignment",
  "project-work": "Project Work",
  project: "Project Work",
  revision: "Revision",
  practice: "Practice"
};

const TYPE_OPTIONS = [
  { value: "self-study", label: "Study" },
  { value: "assignment", label: "Assignment" },
  { value: "project-work", label: "Project Work" },
  { value: "revision", label: "Revision" },
  { value: "practice", label: "Practice" }
];

const DEFAULT_FORM = {
  subject: "",
  startTime: "",
  endTime: "",
  location: "",
  priority: "medium",
  type: "self-study"
};

export default function StudySchedule({
  schedules = [],
  lectures = [],
  isLoading,
  onScheduleChange
}) {
  const [showForm, setShowForm] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [localSchedules, setLocalSchedules] = useState(schedules);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingDeleteSchedule, setPendingDeleteSchedule] = useState(null);
  const [clashNotice, setClashNotice] = useState("");
  const [clockTick, setClockTick] = useState(Date.now());

  const timeAwareSchedules = deriveLectureStatuses(localSchedules, new Date(clockTick));
  const displaySchedules = [...timeAwareSchedules].sort((a, b) => {
    const ai = STAGE_ORDER.indexOf(a?.status);
    const bi = STAGE_ORDER.indexOf(b?.status);
    const left = ai === -1 ? Number.MAX_SAFE_INTEGER : ai;
    const right = bi === -1 ? Number.MAX_SAFE_INTEGER : bi;
    return left - right;
  });
  const activeSchedules = displaySchedules.filter((item) => item?.status !== "completed");
  const completedSchedules = displaySchedules.filter((item) => item?.status === "completed");

  const ongoingCount = displaySchedules.filter((item) => item?.status === "ongoing").length;
  const upcomingCount = displaySchedules.filter((item) => item?.status === "upcoming").length;
  const laterCount = displaySchedules.filter(
    (item) => item?.status === "later" || item?.status === "following"
  ).length;

  useEffect(() => {
    setLocalSchedules(schedules);
  }, [schedules]);

  useEffect(() => {
    const intervalId = setInterval(() => setClockTick(Date.now()), 15000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!showForm || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      closeScheduleEditor();
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.subject || !formData.startTime || !formData.endTime) return;
    if (!isValidLectureTimeRange(formData.startTime, formData.endTime)) return;

    const timeRange = buildTimeRange(formData.startTime, formData.endTime);
    const duration = getDurationFromRange(timeRange);
    const editingId = editingSchedule?.id || editingSchedule?._id;
    const conflict = findScheduleConflict({
      candidate: {
        ...editingSchedule,
        subject: formData.subject,
        kind: "study",
        timeRange
      },
      lectures,
      studySchedules: localSchedules,
      excludeId: editingId
    });
    if (conflict) {
      setClashNotice(formatScheduleConflictMessage(conflict));
      return;
    }

    const status = getLectureStatusForPayload(
      {
        ...editingSchedule,
        subject: formData.subject,
        timeRange
      },
      localSchedules,
      editingId
    );

    setIsSaving(true);
    const payload = {
      kind: "study",
      subject: formData.subject,
      timeRange,
      duration,
      location: formData.location,
      priority: formData.priority,
      type: formData.type,
      status
    };

    const request = editingId
      ? safeRequest(() => api.patch(`/academics/schedule/${editingId}`, payload))
      : safeRequest(() => api.post(`/academics/schedule`, payload));

    const { data, error } = await request;
    if (!error && data) {
      const nextItem = data;
      if (editingSchedule?.id || editingSchedule?._id) {
        setLocalSchedules((prev) =>
          prev.map((item) => ((item.id || item._id) === editingId ? nextItem : item))
        );
      } else {
        setLocalSchedules((prev) => [nextItem, ...prev]);
      }

      onScheduleChange?.(nextItem, Boolean(editingSchedule?.id || editingSchedule?._id));
      setShowForm(false);
      setEditingSchedule(null);
      setFormData(DEFAULT_FORM);
    }
    setIsSaving(false);
  };

  const handleEdit = (schedule) => {
    const { start, end } = splitTimeRange(schedule.timeRange || "");
    setEditingSchedule(schedule);
    setFormData({
      subject: schedule.subject || "",
      startTime: toTimeInputValue(start),
      endTime: toTimeInputValue(end),
      location: schedule.location || "",
      priority: schedule.priority || "medium",
      type: schedule.type || "self-study"
    });
    setShowForm(true);
  };

  const handleDelete = (schedule) => {
    setPendingDeleteSchedule(schedule || null);
  };

  const closeDeleteModal = () => {
    if (isSaving) return;
    setPendingDeleteSchedule(null);
  };

  const confirmDeleteSchedule = async () => {
    const schedule = pendingDeleteSchedule;
    const scheduleId = schedule?.id || schedule?._id;
    if (!scheduleId) return;
    setIsSaving(true);
    const { error } = await safeRequest(() => api.del(`/academics/schedule/${scheduleId}`));
    if (!error) {
      setLocalSchedules((prev) => prev.filter((item) => (item.id || item._id) !== scheduleId));
      onScheduleChange?.(schedule, true, "delete");
      setPendingDeleteSchedule(null);
    }
    setIsSaving(false);
  };

  const closeScheduleEditor = () => {
    setShowForm(false);
    setEditingSchedule(null);
    setFormData(DEFAULT_FORM);
  };

  return (
    <div className="study-schedule-section container">
      <div
        className="container-head btn-success collapsible-head"
        role="button"
        tabIndex={0}
        aria-expanded={!isCollapsed}
        onClick={() => setIsCollapsed((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setIsCollapsed((prev) => !prev);
          }
        }}
      >
        <div className="head-text">
          <PiCalendar className="head-icon" />
          <h2>Study Schedule</h2>
        </div>
        <div className="section-actions">
          <button
            className="action-btn add-btn"
            onClick={(event) => {
              event.stopPropagation();
              if (showForm) {
                closeScheduleEditor();
                return;
              }
              setEditingSchedule(null);
              setFormData(DEFAULT_FORM);
              setShowForm(true);
            }}
          >
            <PiPlus /> {showForm ? "Cancel" : "Add Schedule"}
          </button>
        </div>
      </div>

      {isCollapsed ? (
        <div className="container-collapsed-summary">
          <span>{displaySchedules.length} total study item(s)</span>
          <span>{ongoingCount} now</span>
          <span>{upcomingCount} next</span>
          <span>{laterCount} later</span>
        </div>
      ) : (
        <div className="container-body">
          <div className="study-list">
            {isLoading ? (
              <div className="skeleton-grid">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="skeleton-card">
                    <Skeleton style={{ width: "40%", height: 12 }} />
                    <Skeleton style={{ width: "70%", height: 12 }} />
                    <Skeleton style={{ width: "55%", height: 12 }} />
                  </div>
                ))}
              </div>
            ) : displaySchedules.length === 0 ? (
              <EmptyState
                icon={<PiCalendar />}
                title="No study schedule yet"
                message="Create your first study plan to stay on track."
              />
            ) : (
              <>
                {activeSchedules.map((schedule, index) => (
                  <StudyCard
                    key={`${schedule.id || schedule._id || "study"}-${index}`}
                    schedule={schedule}
                    stageLabel={STAGE_LABELS[schedule?.status] || "Following"}
                    onEdit={() => handleEdit(schedule)}
                    onDelete={() => handleDelete(schedule)}
                    isSaving={isSaving}
                  />
                ))}

                {completedSchedules.length ? (
                  <div className="academic-completed-divider" role="separator" aria-label="Completed schedules">
                    <span>Completed</span>
                  </div>
                ) : null}

                {completedSchedules.map((schedule, index) => (
                  <StudyCard
                    key={`${schedule.id || schedule._id || "completed-study"}-${index}`}
                    schedule={schedule}
                    stageLabel={STAGE_LABELS[schedule?.status] || "Following"}
                    onEdit={() => handleEdit(schedule)}
                    onDelete={() => handleDelete(schedule)}
                    isSaving={isSaving}
                  />
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {showForm && typeof document !== "undefined" && createPortal(
        <div className="modal-overlay academics-modal-overlay" onClick={closeScheduleEditor}>
          <div className="modal-shell schedule-editor-shell" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header schedule-editor-header">
              <div className="schedule-editor-title-wrap">
                <div className="modal-title schedule-editor-title">{editingSchedule ? "Edit Schedule" : "Add Schedule"}</div>
                <p className="schedule-editor-subtitle">
                  {editingSchedule ? "Update your plan and stay on track." : "Plan your study time with a clear and simple structure."}
                </p>
              </div>
              <button className="modal-close" onClick={closeScheduleEditor} aria-label="Close">
                <PiX />
              </button>
            </div>
            <div className="modal-content">
              <form className="schedule-editor-form" onSubmit={handleSubmit}>
                <div className="form-group schedule-field">
                  <label className="schedule-label">Subject / Topic *</label>
                  <input
                    type="text"
                    className="form-control schedule-input"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="What will you study?"
                    required
                  />
                </div>

                <div className="form-row schedule-editor-grid schedule-editor-grid--two">
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Start Time *</label>
                    <input
                      type="time"
                      className="form-control schedule-input"
                      value={formData.startTime}
                      onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group schedule-field">
                    <label className="schedule-label">End Time *</label>
                    <input
                      type="time"
                      className="form-control schedule-input"
                      value={formData.endTime}
                      onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-row schedule-editor-grid schedule-editor-grid--two">
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Study Location</label>
                    <input
                      type="text"
                      className="form-control schedule-input"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="e.g. Library, Hostel Reading Room"
                    />
                  </div>
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Schedule Type</label>
                    <select
                      className="form-control schedule-input"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    >
                      {TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-row schedule-editor-grid schedule-editor-grid--two">
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Priority</label>
                    <select
                      className="form-control schedule-input"
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Status</label>
                    <input
                      type="text"
                      className="form-control schedule-input"
                      value="Auto by time range"
                      readOnly
                    />
                  </div>
                </div>

                <p className="schedule-editor-hint">
                  Duration and status are generated automatically from the selected start and end time.
                </p>

                <div className="modal-actions schedule-editor-actions">
                  <button type="button" className="btn btn-secondary schedule-editor-btn" onClick={closeScheduleEditor}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary schedule-editor-btn" disabled={isSaving}>
                    {isSaving ? "Saving..." : editingSchedule ? "Update Schedule" : "Add Schedule"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      <ConfirmModal
        isOpen={Boolean(pendingDeleteSchedule)}
        title="Delete schedule?"
        message={`"${pendingDeleteSchedule?.subject || "This study schedule"}" will be removed from your plan.`}
        confirmText="Delete"
        cancelText="Keep"
        onClose={closeDeleteModal}
        onConfirm={confirmDeleteSchedule}
        isLoading={isSaving}
      />

      <InfoModal
        isOpen={Boolean(clashNotice)}
        title="Schedule Time Clash"
        message={clashNotice}
        buttonText="Okay"
        onClose={() => setClashNotice("")}
      />

    </div>
  );
}

function StudyCard({
  schedule,
  stageLabel,
  onEdit,
  onDelete,
  isSaving
}) {
  const typeLabel = TYPE_LABELS[String(schedule?.type || "self-study").toLowerCase()] || "Study";
  const courseCodeText = schedule?.courseCode || schedule?.code || "";
  const locationText = schedule?.location || "Library or reading room not set";
  const timeText = schedule?.timeRange
    ? formatTimeRangeWithMeridiem(schedule.timeRange)
    : "Time TBA";
  const durationText = schedule?.duration || "Hours TBA";
  const statusClass = schedule?.status || "later";
  const statusText = stageLabel || STAGE_LABELS[statusClass] || "Following";

  return (
    <div className={`academic-timeline-item study-timeline-item status-${statusClass}`}>
      <span className={`academic-timeline-node status-${statusClass}`} aria-hidden="true">
        <PiCalendar />
      </span>

      <article className={`schedule-item-card study-card status-${statusClass} priority-${schedule.priority}`}>
        <div className="schedule-item-main">
          <div className="schedule-item-top">
            <span className="course-code-pill">{courseCodeText || "SCHEDULE"}</span>
            <span className="schedule-hours-pill">{durationText}</span>
          </div>

          <h3 className="schedule-item-title">{schedule.subject || "Study schedule"}</h3>
          <div className="schedule-item-divider" />

          <div className="schedule-item-meta-row">
            <span className="schedule-meta-item">
              <PiMapPin className="schedule-meta-icon" />
              <span className="schedule-meta-value">{locationText}</span>
            </span>
            <span className="schedule-meta-item">
              <PiNotebook className="schedule-meta-icon" />
              <span className="schedule-meta-value">{typeLabel}</span>
            </span>
            <span className="schedule-meta-item meta-time">
              <PiClock className="schedule-meta-icon" />
              <span className="schedule-meta-value">{timeText}</span>
            </span>
          </div>

          <div className="schedule-item-footer">
            <span className={`status-btn status-${statusClass}`}>
              {statusText}
            </span>
            <div className="schedule-item-actions">
              <button className="academic-action-btn" onClick={onEdit} title="Edit" disabled={isSaving}>
                <PiNotePencil />
              </button>
              <button className="academic-action-btn action-danger-btn" title="Delete" onClick={onDelete} disabled={isSaving}>
                <PiTrash />
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
