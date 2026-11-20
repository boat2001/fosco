import { 
  PiWallet,
  PiMoney,
  PiClock,
  PiWarningCircle
} from "react-icons/pi";

export default function SummarySection({ summaryData }) {
  return (
    <div className="fees-summary-grid">
      <div className="summary-card">
        <div className="summary-header">
          <div className="summary-icon" style={{ background: 'rgba(42, 157, 143, 0.1)', color: 'var(--primary-color)' }}>
            <PiWallet />
          </div>
          <span className="summary-title">Total Fees</span>
        </div>
        <div className="summary-amount">₵{summaryData.totalFees.toLocaleString()}</div>
        <div className="summary-subtitle">Academic Year 2024/2025</div>
        <div className="summary-status status-info">Annual Total</div>
      </div>
      
      <div className="summary-card">
        <div className="summary-header">
          <div className="summary-icon" style={{ background: 'rgba(6, 214, 160, 0.1)', color: 'var(--status-paid)' }}>
            <PiMoney />
          </div>
          <span className="summary-title">Amount Paid</span>
        </div>
        <div className="summary-amount">₵{summaryData.amountPaid.toLocaleString()}</div>
        <div className="summary-subtitle">Paid so far</div>
        <div className="summary-status status-good">{((summaryData.amountPaid / summaryData.totalFees) * 100).toFixed(1)}% Paid</div>
      </div>
      
      <div className="summary-card">
        <div className="summary-header">
          <div className="summary-icon" style={{ background: 'rgba(255, 209, 102, 0.1)', color: 'var(--status-pending)' }}>
            <PiClock />
          </div>
          <span className="summary-title">Balance Due</span>
        </div>
        <div className="summary-amount">₵{summaryData.balanceDue.toLocaleString()}</div>
        <div className="summary-subtitle">Remaining balance</div>
        <div className="summary-status status-warning">Payment Due</div>
      </div>
      
      <div className="summary-card">
        <div className="summary-header">
          <div className="summary-icon" style={{ background: 'rgba(239, 71, 111, 0.1)', color: 'var(--status-overdue)' }}>
            <PiWarningCircle />
          </div>
          <span className="summary-title">Overdue</span>
        </div>
        <div className="summary-amount">₵{summaryData.overdue.toLocaleString()}</div>
        <div className="summary-subtitle">Past due date</div>
        <div className="summary-status status-danger">Action Required</div>
      </div>
    </div>
  );
}
