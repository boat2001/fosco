export default function Step_2({
  values,
  onChange,
  onNext,
  onBack,
  onSaveForLater,
  allowBypassValidation = false,
  isSaving
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onNext?.();
  };

  return (
    <section className="ad-step-card">
      <div className="ad-step-head">
        <h2>Step 2: Contact Information</h2>
        <p>We will use these details for important updates.</p>
      </div>

      <form className="ad-step-form" onSubmit={handleSubmit} noValidate={allowBypassValidation}>
        <div className="ad-form-group">
          <label htmlFor="email">Email Address</label>
          <input
            required
            type="email"
            name="email"
            id="email"
            className="input"
            placeholder="eg. name@example.com"
            value={values.email || ""}
            onChange={(event) => onChange?.("email", event.target.value)}
          />
        </div>

        <div className="ad-form-group">
          <label htmlFor="phone">Phone Number</label>
          <input
            required
            type="tel"
            name="phone"
            id="phone"
            className="input"
            placeholder="eg. 055 033 4554"
            value={values.phone || ""}
            onChange={(event) => onChange?.("phone", event.target.value)}
          />
        </div>

        <div className="ad-form-group">
          <label htmlFor="gender">Gender</label>
          <select
            required
            name="gender"
            id="gender"
            value={values.gender || ""}
            onChange={(event) => onChange?.("gender", event.target.value)}
          >
            <option value="">-- select your gender --</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </div>

        <div className="ad-nav-actions">
          <button className="ad-btn ghost" type="button" onClick={onBack} disabled={isSaving}>
            Back
          </button>
          <button className="ad-btn save-later" type="button" onClick={onSaveForLater} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save & continue later"}
          </button>
          <button className="ad-btn primary" type="submit" disabled={isSaving}>
            {isSaving ? "Saving..." : "Continue"}
          </button>
        </div>
      </form>
    </section>
  );
}
