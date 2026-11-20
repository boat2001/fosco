const formatDate = (value) => {
  if (!value) return "To be announced";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
};

const LinkButton = ({ href, label }) => {
  if (!href) return null;
  return (
    <a className="ad-link-chip" href={href} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
};

export default function Step_6({ values, onboarding, loading, onBack, onSaveForLater, isSaving }) {
  const studentName =
    `${onboarding?.student?.firstName || values.firstName || ""} ${
      onboarding?.student?.lastName || values.lastName || ""
    }`.trim() || "Student";
  const uccPortalUrl = onboarding?.portals?.ucc || "https://portal.ucc.edu.gh";
  const howfarPortalUrl = onboarding?.portals?.howfar || onboarding?.accessLinks?.web || "/";

  const activation = onboarding?.activation;
  const isActive = Boolean(activation?.isActive);
  const paymentConfirmed = Boolean(activation?.paymentConfirmed);

  return (
    <section className="ad-step-card">
      <div className="ad-step-head">
        <h2>Step 6: Student Onboarding</h2>
        <p>You are now entering your official onboarding stage as a student on campus.</p>
      </div>

      <div className="ad-step-form ad-onboarding-wrap">
        {loading && <p className="ad-note">Preparing your onboarding details...</p>}

        {!loading && (
          <>
            <div className={`ad-onboarding-status ${isActive ? "active" : "pending"}`}>
              <strong>
                {isActive
                  ? "You have been onboarded as an active student on Howfar."
                  : "Your onboarding is pending final payment confirmation."}
              </strong>
              {!paymentConfirmed && (
                <span>
                  Keep your payment details handy. Your status updates automatically once payment is confirmed.
                </span>
              )}
            </div>

            <div className="ad-onboarding-intro">
              <h3>Welcome, {studentName}</h3>
              <p>
                Congratulations again. Please review your key admission and onboarding details below.
              </p>
            </div>

            <div className="ad-onboarding-grid">
              <article className="ad-onboarding-item">
                <span>Report Date</span>
                <strong>{formatDate(onboarding?.reportDate)}</strong>
              </article>
              <article className="ad-onboarding-item">
                <span>Department</span>
                <strong>{onboarding?.department || values.programme || "To be assigned"}</strong>
              </article>
              <article className="ad-onboarding-item">
                <span>Hall Assignment</span>
                <strong>{onboarding?.hall || "Hall allocation pending"}</strong>
              </article>
              <article className="ad-onboarding-item">
                <span>Prospectus</span>
                {onboarding?.prospectusUrl ? (
                  <a href={onboarding.prospectusUrl} target="_blank" rel="noreferrer">
                    Open prospectus
                  </a>
                ) : (
                  <strong>Will be shared by your college</strong>
                )}
              </article>
            </div>

            <div className="ad-onboarding-block">
              <h3>Portals You Will Use On Campus</h3>
              <p>
                You will use two main portals. The UCC portal is for external assessment and official UCC
                academic services, while Howfar is your college student operations portal.
              </p>
              <div className="ad-onboarding-grid">
                <article className="ad-onboarding-item">
                  <span>UCC Portal (External Assessment)</span>
                  <strong>Use for external assessment, results checking, and key UCC academic tasks.</strong>
                  <a href={uccPortalUrl} target="_blank" rel="noreferrer">
                    Open UCC Portal
                  </a>
                </article>
                <article className="ad-onboarding-item">
                  <span>College Students Portal (Howfar)</span>
                  <strong>
                    Use for announcements, fees, student support, academic schedule, and campus communication.
                  </strong>
                  <a href={howfarPortalUrl} target="_blank" rel="noreferrer">
                    Open Howfar Portal
                  </a>
                </article>
              </div>
            </div>

            <div className="ad-onboarding-block">
              <h3>Howfar Helps You With</h3>
              <ul className="ad-onboarding-list">
                <li>Announcements and important college updates</li>
                <li>Fee tracking and payment records</li>
                <li>Academic schedules and campus notices</li>
                <li>Student support requests and communication tools</li>
              </ul>
            </div>

            <div className="ad-onboarding-block">
              <h3>Access Howfar</h3>
              <p>Open the web app or install the mobile app to stay connected from day one.</p>
              <div className="ad-link-row">
                <LinkButton href={onboarding?.accessLinks?.web} label="Howfar Web App" />
                <LinkButton href={onboarding?.accessLinks?.android} label="Android App" />
                <LinkButton href={onboarding?.accessLinks?.ios} label="iOS App" />
              </div>
            </div>

            <p className="ad-onboarding-wish">
              We wish you all the best in your studies and your journey on campus.
            </p>
          </>
        )}

        <div className="ad-nav-actions">
          <button className="ad-btn ghost" type="button" onClick={onBack} disabled={isSaving}>
            Back
          </button>
          <button className="ad-btn save-later" type="button" onClick={onSaveForLater} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save & continue later"}
          </button>
        </div>
      </div>
    </section>
  );
}
