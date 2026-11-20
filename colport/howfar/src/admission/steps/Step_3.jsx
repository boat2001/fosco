export default function Step_3({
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
        <h2>Step 3: Residence Information</h2>
        <p>This helps your college keep your records complete and accurate.</p>
      </div>

      <form className="ad-step-form" onSubmit={handleSubmit} noValidate={allowBypassValidation}>
        <div className="ad-form-group">
          <label htmlFor="residence">Place of Residence</label>
          <input
            required
            type="text"
            name="residence"
            id="residence"
            className="input"
            placeholder="eg. Assin Foso, Central Region"
            value={values.residence || ""}
            onChange={(event) => onChange?.("residence", event.target.value)}
          />
        </div>

        <div className="ad-form-group">
          <label htmlFor="digitalAddress">Digital Address</label>
          <input
            type="text"
            name="digitalAddress"
            id="digitalAddress"
            className="input"
            placeholder="eg. CA-342-2353"
            value={values.digitalAddress || ""}
            onChange={(event) => onChange?.("digitalAddress", event.target.value)}
          />
        </div>

        <div className="ad-form-group">
          <label htmlFor="parentName">Parent/Guardian&apos;s Name</label>
          <input
            required
            type="text"
            name="parentName"
            id="parentName"
            className="input"
            placeholder="Surname Firstname"
            value={values.parentName || ""}
            onChange={(event) => onChange?.("parentName", event.target.value)}
          />
        </div>

        <div className="ad-form-group">
          <label htmlFor="parentPhone">Parent/Guardian&apos;s Contact</label>
          <input
            required
            type="tel"
            name="parentPhone"
            id="parentPhone"
            className="input"
            placeholder="eg. 0243 883 449"
            value={values.parentPhone || ""}
            onChange={(event) => onChange?.("parentPhone", event.target.value)}
          />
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
