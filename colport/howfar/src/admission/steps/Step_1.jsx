export default function Step_1({
  values,
  onChange,
  onNext,
  onSaveForLater,
  allowBypassValidation = false,
  allowSkipApplicationNumber = false,
  isSaving
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onNext?.();
  };

  return (
    <section className="ad-step-card">
      <div className="ad-step-head">
        <h2>Step 1: Academic Information</h2>
        <p>Provide the details exactly as shown on your admission letter.</p>
      </div>

      <form className="ad-step-form" onSubmit={handleSubmit} noValidate={allowBypassValidation}>
        <div className="ad-form-group">
          <label htmlFor="surname">Full Name</label>
          <div className="ad-input-grid three">
            <input
              required
              type="text"
              name="surname"
              id="surname"
              className="input"
              placeholder="Surname"
              value={values.lastName || ""}
              onChange={(event) => onChange?.("lastName", event.target.value)}
            />
            <input
              required
              type="text"
              name="firstname"
              id="firstname"
              className="input"
              placeholder="First Name"
              value={values.firstName || ""}
              onChange={(event) => onChange?.("firstName", event.target.value)}
            />
            <input
              type="text"
              name="middlename"
              id="middlename"
              className="input"
              placeholder="Middle Name, if any"
              value={values.middleName || ""}
              onChange={(event) => onChange?.("middleName", event.target.value)}
            />
          </div>
        </div>

        <div className="ad-form-group">
          <label htmlFor="appno">Application Number</label>
          <input
            required={!allowSkipApplicationNumber}
            type="text"
            name="appno"
            id="appno"
            className="input"
            placeholder="Check your admission SMS"
            value={values.applicationNumber || ""}
            onChange={(event) => onChange?.("applicationNumber", event.target.value)}
          />
        </div>

        <div className="ad-form-group">
          <label htmlFor="programme-category">Programme Category</label>
          <select
            required
            name="programme-category"
            id="programme-category"
            value={values.programmeCategory || ""}
            onChange={(event) => onChange?.("programmeCategory", event.target.value)}
          >
            <option value="">-- select category as on admission letter --</option>
            <option value="Primary Education">Primary Education</option>
            <option value="JHS Education">JHS Education</option>
          </select>
        </div>

        <div className="ad-form-group">
          <label htmlFor="programme">Programme Offered</label>
          <input
            required
            type="text"
            name="programme"
            id="programme"
            list="courses"
            className="input"
            placeholder="eg. Performing Arts, as on admission letter"
            value={values.programme || ""}
            onChange={(event) => onChange?.("programme", event.target.value)}
          />
          <datalist id="courses">
            <option value="Education"></option>
            <option value="Science"></option>
            <option value="Maths & ICT"></option>
            <option value="Languages"></option>
            <option value="Social Sciences"></option>
            <option value="Creative Arts"></option>
            <option value="Vocational"></option>
          </datalist>
        </div>

        <div className="ad-nav-actions">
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
