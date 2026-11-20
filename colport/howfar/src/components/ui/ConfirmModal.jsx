import { useEffect } from "react";
import { createPortal } from "react-dom";
import { PiX } from "react-icons/pi";
import "./Modal.css";

export default function ConfirmModal({
  isOpen,
  title = "Confirm action",
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onClose,
  isLoading = false
}) {
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-shell confirm-modal-shell" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{title}</div>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <PiX />
          </button>
        </div>
        <div className="modal-content">
          {message && <p style={{ margin: 0 }}>{message}</p>}
          <div className="modal-actions confirm-modal-actions">
            <button className="btn btn-secondary" onClick={onClose} disabled={isLoading}>
              {cancelText}
            </button>
            <button className="btn btn-danger" onClick={onConfirm} disabled={isLoading}>
              {isLoading ? "Please wait..." : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
