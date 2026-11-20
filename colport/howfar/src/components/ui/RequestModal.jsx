import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PiX } from "react-icons/pi";
import "./Modal.css";

export default function RequestModal({
  isOpen,
  title = "New request",
  category = "General",
  mode = "default",
  submitLabel,
  onSubmit,
  onClose
}) {
  const [form, setForm] = useState({
    subject: "",
    message: "",
    priority: "Medium",
    startDate: "",
    endDate: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const isStatementMode = mode === "statement_range";
  const actionLabel = submitLabel || (isStatementMode ? "Generate fees statement" : "Submit request");

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleChange = (field, value) => {
    setFormError("");
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    let payload;

    if (isStatementMode) {
      if (!form.startDate || !form.endDate) {
        setFormError("Please select both start and end dates.");
        return;
      }
      if (form.startDate > form.endDate) {
        setFormError("Start date cannot be after end date.");
        return;
      }
      payload = {
        subject: `Fees statement (${form.startDate} to ${form.endDate})`,
        message: `Please generate my fees statement from ${form.startDate} to ${form.endDate}.`,
        priority: "Medium",
        category,
        startDate: form.startDate,
        endDate: form.endDate
      };
    } else {
      if (!form.subject.trim() || !form.message.trim()) return;
      payload = {
        subject: form.subject.trim(),
        message: form.message.trim(),
        priority: form.priority,
        category
      };
    }

    setIsSubmitting(true);
    const success = await onSubmit?.(payload);
    setIsSubmitting(false);
    if (success) {
      setForm({ subject: "", message: "", priority: "Medium", startDate: "", endDate: "" });
      setFormError("");
      onClose?.();
    }
  };

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-shell request-modal-shell" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="request-modal-title-wrap">
            <div className="modal-title">{title}</div>
            <div className="request-modal-category">{category}</div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <PiX />
          </button>
        </div>
        <div className="modal-content">
          <form className={`request-modal-form ${isStatementMode ? "is-statement" : ""}`} onSubmit={handleSubmit}>
            {isStatementMode ? (
              <>
                <p className="request-modal-note">
                  Select the date range for the statement you want to generate.
                </p>
                <div className="request-date-grid">
                  <div className="form-group request-field">
                    <label className="request-label">Start Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={form.startDate}
                      onChange={(event) => handleChange("startDate", event.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group request-field">
                    <label className="request-label">End Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={form.endDate}
                      onChange={(event) => handleChange("endDate", event.target.value)}
                      required
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="form-group request-field">
                  <label className="request-label">Subject</label>
                  <input
                    className="form-control"
                    value={form.subject}
                    onChange={(event) => handleChange("subject", event.target.value)}
                    placeholder="Brief title"
                  />
                </div>
                <div className="form-group request-field">
                  <label className="request-label">Message</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    value={form.message}
                    onChange={(event) => handleChange("message", event.target.value)}
                    placeholder="Describe your request"
                  />
                </div>
                <div className="form-group request-field">
                  <label className="request-label">Priority</label>
                  <select
                    className="form-control"
                    value={form.priority}
                    onChange={(event) => handleChange("priority", event.target.value)}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </>
            )}
            {formError && <p className="request-form-error">{formError}</p>}
            <div className="modal-actions request-modal-actions">
              <button className="btn btn-secondary" type="button" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </button>
              <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Processing..." : actionLabel}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
}
