export default function Step_4({
  values,
  onChange,
  onPayOnline,
  onPayAtBank,
  onBack,
  onNext,
  onSaveForLater,
  allowContinueWithoutPayment = false,
  isSaving
}) {
  const handleBankSubmit = (event) => {
    event.preventDefault();
    onPayAtBank?.(values.paymentReference || "");
  };

  const paymentStatus = values.paymentStatus || "pending";
  const canContinue = allowContinueWithoutPayment || paymentStatus !== "pending";

  return (
    <section className="ad-step-card">
      <div className="ad-step-head">
        <h2>Step 4: Pay Admission Fees</h2>
        <p>Select a payment option and proceed with your admission payment.</p>
      </div>

      <div className="ad-step-form">
        <span className="ad-note">
          Payment status: <b>{paymentStatus}</b>
        </span>

        <div className="ad-payment-grid">
          <button className="ad-payment-option" type="button" onClick={onPayOnline} disabled={isSaving}>
            <span className="ad-payment-title">Pay online</span>
            <span className="ad-payment-copy">Use Mobile Money, credit card, or bank account.</span>
          </button>
          <button
            className={`ad-payment-option ${values.paymentMethod === "bank" ? "active" : ""}`}
            type="button"
            onClick={() => onChange?.("paymentMethod", "bank")}
            disabled={isSaving}
          >
            <span className="ad-payment-title">Pay at bank</span>
            <span className="ad-payment-copy">Pay physically at bank and submit your teller/reference here.</span>
          </button>
        </div>

        <form className="ad-bank-form" onSubmit={handleBankSubmit}>
          <label htmlFor="paymentReference">Bank payment reference (teller number)</label>
          <input
            type="text"
            id="paymentReference"
            className="input"
            placeholder="Enter teller or reference"
            value={values.paymentReference || ""}
            onChange={(event) => onChange?.("paymentReference", event.target.value)}
          />

          <div className="ad-bank-actions">
            <button className="ad-btn secondary" type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Submit bank payment"}
            </button>
          </div>
        </form>

        <span className="ad-note">Note: Deadline of fee payment is 20th January.</span>

        <div className="ad-nav-actions">
          <button className="ad-btn ghost" type="button" onClick={onBack} disabled={isSaving}>
            Back
          </button>
          <button className="ad-btn save-later" type="button" onClick={onSaveForLater} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save & continue later"}
          </button>
          <button
            className="ad-btn primary"
            type="button"
            onClick={onNext}
            disabled={isSaving || !canContinue}
          >
            Continue to documents
          </button>
        </div>
      </div>
    </section>
  );
}
