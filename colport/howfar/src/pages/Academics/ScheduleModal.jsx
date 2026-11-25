import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { PiX } from "react-icons/pi";
import { buildTimeRange, isValidLectureTimeRange, splitTimeRange, toTimeInputValue } from "./lectureTimeUtils";
import "../../components/ui/Modal.css";

export default function ScheduleModal({
  isOpen,
  mode = "lecture",
  initialData,
  isSaving = false,
  onClose,
  onSubmit
}) {
  const [form, setForm] = useState({});

  useEffect(() => {
    if (mode !== "lecture") {
      setForm(initialData || {});
      return;
    }

    const next = initialData || {};
    const { start, end } = splitTimeRange(next.timeRange);
    setForm({
      ...next,
      venue: next.venue || next.location || "",
      startTime: toTimeInputValue(start),
      endTime: toTimeInputValue(end)
    });
  }, [initialData, mode]);

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isLecture) {
      if (!isValidLectureTimeRange(form.startTime, form.endTime)) return;
      const payload = {
        ...form,
        location: form.venue || form.location || "",
        timeRange: buildTimeRange(form.startTime, form.endTime)
      };
      delete payload.startTime;
      delete payload.endTime;
      delete payload.venue;
      onSubmit?.(payload);
      return;
    }
    onSubmit?.(form);
  };

  const isLecture = mode === "lecture";

  return createPortal(
    <div className="modal-overlay academics-modal-overlay" onClick={onClose}>
      <div className="modal-shell schedule-editor-shell" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header schedule-editor-header">
          <div className="schedule-editor-title-wrap">
            <div className="modal-title schedule-editor-title">
              {isLecture ? "Add Lecture" : "Add Study Schedule"}
            </div>
            <p className="schedule-editor-subtitle">
              {isLecture ? "Capture your timetable clearly so you do not miss class." : "Create a focused study plan in a few quick steps."}
            </p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <PiX />
          </button>
        </div>
        <div className="modal-content">
          <form className="schedule-editor-form" onSubmit={handleSubmit}>
            {isLecture ? (
              <>
                <div className="schedule-editor-grid schedule-editor-grid--two">
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Course Code</label>
                    <input
                      className="form-control schedule-input"
                      value={form.courseCode || ""}
                      onChange={(event) => handleChange("courseCode", event.target.value)}
                      placeholder="e.g. EBS 121"
                      required
                    />
                  </div>
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Course Title</label>
                    <input
                      className="form-control schedule-input"
                      value={form.courseTitle || form.courseName || ""}
                      onChange={(event) => handleChange("courseTitle", event.target.value)}
                      placeholder="e.g. Curriculum Studies"
                      required
                    />
                  </div>
                </div>
                <div className="schedule-editor-grid schedule-editor-grid--two">
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Start Time</label>
                    <input
                      type="time"
                      className="form-control schedule-input"
                      value={form.startTime || ""}
                      onChange={(event) => handleChange("startTime", event.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group schedule-field">
                    <label className="schedule-label">End Time</label>
                    <input
                      type="time"
                      className="form-control schedule-input"
                      value={form.endTime || ""}
                      onChange={(event) => handleChange("endTime", event.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="schedule-editor-grid schedule-editor-grid--two">
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Lecture Hall / Venue</label>
                    <input
                      className="form-control schedule-input"
                      value={form.venue || ""}
                      onChange={(event) => handleChange("venue", event.target.value)}
                      placeholder="e.g. Block B LT 2"
                    />
                  </div>
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Lecturer</label>
                    <input
                      className="form-control schedule-input"
                      value={form.instructor || ""}
                      onChange={(event) => handleChange("instructor", event.target.value)}
                      placeholder="Lecturer name"
                    />
                  </div>
                </div>
                <p className="schedule-editor-hint">
                  Status and duration are generated automatically from the lecture start and end time.
                </p>
              </>
            ) : (
              <>
                <div className="form-group schedule-field">
                  <label className="schedule-label">Subject / Topic</label>
                  <input
                    className="form-control schedule-input"
                    value={form.subject || ""}
                    onChange={(event) => handleChange("subject", event.target.value)}
                    placeholder="What will you study?"
                    required
                  />
                </div>
                <div className="schedule-editor-grid schedule-editor-grid--two">
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Time Range</label>
                    <input
                      className="form-control schedule-input"
                      value={form.timeRange || ""}
                      onChange={(event) => handleChange("timeRange", event.target.value)}
                      placeholder="e.g. 7:00 PM - 9:00 PM"
                      required
                    />
                  </div>
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Duration</label>
                    <input
                      className="form-control schedule-input"
                      value={form.duration || ""}
                      onChange={(event) => handleChange("duration", event.target.value)}
                      placeholder="e.g. 2 hours"
                      required
                    />
                  </div>
                </div>
                <div className="schedule-editor-grid schedule-editor-grid--two">
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Study Location</label>
                    <input
                      className="form-control schedule-input"
                      value={form.location || ""}
                      onChange={(event) => handleChange("location", event.target.value)}
                      placeholder="e.g. Library, Hostel Reading Room"
                    />
                  </div>
                  <div className="form-group schedule-field">
                    <label className="schedule-label">Priority</label>
                    <select
                      className="form-control schedule-input"
                      value={form.priority || "medium"}
                      onChange={(event) => handleChange("priority", event.target.value)}
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>
                <div className="form-group schedule-field">
                  <label className="schedule-label">Session Type</label>
                  <select
                    className="form-control schedule-input"
                    value={form.type || "self-study"}
                    onChange={(event) => handleChange("type", event.target.value)}
                  >
                    <option value="self-study">Self Study</option>
                    <option value="assignment">Assignment</option>
                    <option value="meeting">Meeting</option>
                    <option value="revision">Revision</option>
                  </select>
                </div>
                <p className="schedule-editor-hint">
                  Tip: use clear time blocks and one focus topic per session.
                </p>
              </>
            )}

            <div className="modal-actions schedule-editor-actions">
              <button className="btn btn-secondary schedule-editor-btn" type="button" onClick={onClose}>
                Cancel
              </button>
              <button className="btn btn-primary schedule-editor-btn" type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Schedule"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
}
