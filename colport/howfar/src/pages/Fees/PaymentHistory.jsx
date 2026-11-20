import { 
  PiReceipt,
  PiCheckCircle,
  PiClock,
  PiXCircle,
  PiDownload,
  PiEye,
  PiPrinter
} from "react-icons/pi";

export default function PaymentHistory({ payments, onViewReceipt }) {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'paid': return <PiCheckCircle />;
      case 'pending': return <PiClock />;
      case 'failed': return <PiXCircle />;
      default: return <PiClock />;
    }
  };

  return (
    <div className="payment-history">
      <div className="section-header">
        <div className="section-title">
          <PiReceipt className="section-icon" />
          <h2>Payment History</h2>
        </div>
        <span className="section-subtitle">{payments.length} transactions</span>
      </div>
      
      <div className="table-container">
        <table className="payment-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id} className="payment-row">
                <td>{formatDate(payment.date)}</td>
                <td>{payment.description}</td>
                <td>₵{payment.amount.toLocaleString()}</td>
                <td>
                  <span className={`payment-status status-${payment.status}`}>
                    {getStatusIcon(payment.status)}
                    {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                  </span>
                </td>
                <td>
                  <div className="payment-actions">
                    <button 
                      className="action-btn"
                      onClick={() => onViewReceipt(payment)}
                      title="View Receipt"
                    >
                      <PiEye />
                    </button>
                    <button className="action-btn" title="Download Receipt">
                      <PiDownload />
                    </button>
                    <button className="action-btn" title="Print Receipt">
                      <PiPrinter />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
