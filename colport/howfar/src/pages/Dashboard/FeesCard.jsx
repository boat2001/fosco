import { PiHandCoinsBold, PiCurrencyGbp } from "react-icons/pi";
import { useNavigate } from "react-router-dom";
import EmptyState from "../../components/ui/EmptyState";

const FeesCard = ({ fees }) => {
  const navigate = useNavigate();
  const { paid = 0, remaining = 0, total = 0, status = "Paying" } = fees || {};
  const hasFees = Boolean(total || paid || remaining);
  
  const handlePayFees = () => {
    navigate('/fees');
  };

  const handleViewDetails = () => {
    navigate('/fees#fees-breakdown');
  };

  return (
    <div className="card green dashboard-card dashboard-fees" onClick={handlePayFees}>
      <div className="card-head">
        <p className="card-head-text">
          Fees<span className="card-icon"><PiHandCoinsBold /></span>
        </p>
        <span className="status">{status}</span>
      </div>
      {hasFees ? (
        <>
          <div className="fees-content">
            <div className="fees-card paid">
              <span className="card-amount paid">
                <span className="cur">GH&#8373; </span>
                <span className="actual">{paid.toLocaleString()}</span>
              </span>
              <p className="card-text paid">Paid</p>
            </div>
            <div className="fees-card remaining">
              <span className="card-amount remaining">
                <span className="cur">GH&#8373; </span>
                <span className="actual">{remaining.toLocaleString()}</span>
              </span>
              <p className="card-text remaining">Remaining</p>
            </div>
            <div className="fees-card total">
              <span className="card-amount total">
                <span className="cur">GH&#8373; </span>
                <span className="actual">{total.toLocaleString()}</span>
              </span>
              <p className="card-text total">Total</p>
            </div>
          </div>
          <div className="fees-actions">
            <button
              className="btn btn-primary"
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                handlePayFees();
              }}
            >
              Pay Now
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                handleViewDetails();
              }}
            >
              View Details
            </button>
          </div>
        </>
      ) : (
        <div className="card-contents">
          <EmptyState
            icon={<PiCurrencyGbp />}
            title="No fee data yet"
            message="Your fee ledger will appear here once invoicing is ready."
          />
        </div>
      )}
    </div>
  );
};

export default FeesCard;

