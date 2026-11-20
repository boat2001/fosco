import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PiX, PiCreditCard, PiDeviceMobile, PiBank, PiQrCode } from "react-icons/pi";

export default function PaymentModal({ isOpen, onClose, paymentDetails }) {
  const [selectedMethod, setSelectedMethod] = useState("mobile_money");
  const [amount, setAmount] = useState(paymentDetails?.amount || "");
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  const paymentMethods = [
    { id: "mobile_money", name: "Mobile Money", icon: <PiDeviceMobile />, color: "#FF6B35" },
    { id: "card", name: "Credit/Debit Card", icon: <PiCreditCard />, color: "#2A9D8F" },
    { id: "bank_transfer", name: "Bank Transfer", icon: <PiBank />, color: "#118AB2" },
    { id: "qr_code", name: "QR Code", icon: <PiQrCode />, color: "#E9C46A" }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    onClose();
  };

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Make Payment</div>
          <button className="modal-close" onClick={onClose}>
            <PiX />
          </button>
        </div>

        <div className="modal-content">
          <form className="payment-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Amount to Pay (GHS)</label>
              <input
                type="number"
                className="form-control"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <div className="payment-methods">
                {paymentMethods.map((method) => (
                  <div
                    key={method.id}
                    className={`payment-method ${selectedMethod === method.id ? 'selected' : ''}`}
                    onClick={() => setSelectedMethod(method.id)}
                  >
                    <div className="method-icon" style={{ color: method.color }}>
                      {method.icon}
                    </div>
                    <span className="method-name">{method.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Payment Reference (Optional)</label>
              <input
                type="text"
                className="form-control"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Enter reference"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Total Amount</label>
              <div className="summary-amount" style={{ fontSize: '1.5rem' }}>
                GHS {parseFloat(amount || 0).toLocaleString()}
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Proceed to Payment
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
}
