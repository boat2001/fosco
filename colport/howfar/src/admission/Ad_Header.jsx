import { resolveCollegeBranding } from "../lib/Utils";

export default function Ad_Header({ collegeName, collegeCode }) {
  const { collegeName: resolvedCollegeName, collegeLogo } = resolveCollegeBranding({
    collegeInfo: {
      name: collegeName,
      shortName: collegeCode,
      id: collegeCode
    },
    fallbackName: collegeCode ? `${collegeCode.toUpperCase()} College of Education` : "Fosco College of Education"
  });
  const label = resolvedCollegeName || "Fosco College of Education";
  const logoSrc = collegeLogo || "/howfar/fosco.png";

  return (
    <header className="ad-header" role="banner">
      <div className="ad-head">
        <div className="ad-brand">
          <span className="ad-howfar">
            H<img className="ad-howfar-logo" src="/howfar/howfar-logo-nobg.png" alt="o" />
            wfar
          </span>
          <span className="ad-brand-sub">Student Admissions</span>
        </div>
        <div className="ad-institution">
          <span className="ad-title-pill">
            <span className="ad-college-dot" aria-hidden="true"></span>
            <span>Admission Portal</span>
          </span>
          <span className="ad-college-row">
            <img className="ad-logo-image" src={logoSrc} alt={`${label} logo`} />
            <span className="ad-college">{label}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
