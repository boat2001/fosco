import { useEffect } from "react";
import { createPortal } from "react-dom";
import { PiX, PiDownload, PiPrinter, PiCheckCircle } from "react-icons/pi";

export default function ReceiptModal({ receipt, onClose, onDownload, onPrint }) {
  const normalizedStatus = receipt?.status === "completed" ? "paid" : (receipt?.status || "pending");

  useEffect(() => {
    if (!receipt || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [receipt]);

  useEffect(() => {
    if (!receipt) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [receipt, onClose]);

  if (!receipt || typeof document === "undefined") return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "paid":
        return "#1f9f5d";
      case "pending":
        return "#f39a2a";
      case "failed":
        return "#d53a4f";
      default:
        return "#64748b";
    }
  };

  const statusLabel = normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1);
  const statusColor = getStatusColor(normalizedStatus);

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-shell receipt-modal-shell" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Payment Receipt</div>
          <button className="modal-close" onClick={onClose} aria-label="Close receipt">
            <PiX />
          </button>
        </div>

        <div className="modal-content receipt-modal-content">
          <div className="receipt-content">
            <div className={`receipt-status-banner status-${normalizedStatus}`}>
              <div className="receipt-icon" style={{ color: statusColor }}>
                <PiCheckCircle />
              </div>
              <div className="receipt-status-text">
                <h3 style={{ color: statusColor }}>Payment {statusLabel}</h3>
                <p>Reference: {receipt.reference}</p>
              </div>
            </div>

            <div className="receipt-details">
              <div className="detail-row">
                <span className="detail-label">Reference Number</span>
                <span className="detail-value mono">{receipt.reference}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Date</span>
                <span className="detail-value">{formatDate(receipt.date)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Description</span>
                <span className="detail-value">{receipt.description}</span>
              </div>
              <div className="detail-row amount-row">
                <span className="detail-label">Amount</span>
                <span className="detail-value amount">GHS {Number(receipt.amount || 0).toLocaleString()}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status</span>
                <span className={`detail-value receipt-status-chip status-${normalizedStatus}`}>
                  {statusLabel}
                </span>
              </div>
            </div>

            <div className="receipt-actions">
              <button className="btn btn-secondary receipt-btn" type="button" onClick={onDownload}>
                <PiDownload /> Download
              </button>
              <button className="btn btn-secondary receipt-btn" type="button" onClick={onPrint}>
                <PiPrinter /> Print
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
