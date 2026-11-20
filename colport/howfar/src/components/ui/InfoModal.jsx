import { useEffect } from "react";
import { createPortal } from "react-dom";
import { PiX } from "react-icons/pi";
import "./Modal.css";

export default function InfoModal({
  isOpen,
  title = "Notice",
  message,
  // eslint-disable-next-line no-unused-vars -- kept for API compatibility; the OK button below is currently disabled
  buttonText = "Okay",
  onClose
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
      <div className="modal-shell info-modal-shell" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{title}</div>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <PiX />
          </button>
        </div>
        <div className="modal-content">
          {message ? <p style={{ margin: 0 }}>{message}</p> : null}
          <div className="modal-actions info-modal-actions">
            {/*<button className="btn btn-primary" onClick={onClose}>
              {buttonText}
            </button>*/}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
