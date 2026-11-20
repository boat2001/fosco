import { PiDoorOpenBold, PiBookOpen, PiGraduationCap } from "react-icons/pi";

const UccPortalCard = ({ links = [] }) => {
  const resolveIcon = (link) => {
    if (link?.icon && typeof link.icon !== "string") {
      return link.icon;
    }
    if (link?.action === "check_results") {
      return <PiGraduationCap />;
    }
    return <PiBookOpen />;
  };

  const handlePortalAction = (action, url) => {
    switch(action) {
      case 'register_courses':
        // Open UCC portal in new tab or iframe
        window.open('https://portal.ucc.edu.gh/course-registration', '_blank');
        break;
      case 'check_results':
        window.open('https://portal.ucc.edu.gh/results', '_blank');
        break;
      case 'academic_calendar':
        window.open('https://portal.ucc.edu.gh/calendar', '_blank');
        break;
      case 'student_portal':
        window.open('https://portal.ucc.edu.gh', '_blank');
        break;
      default:
        if (url) {
          window.open(url, '_blank');
        } else {
          window.open('https://portal.ucc.edu.gh', '_blank');
        }
    }
  };

  const defaultLinks = [
    { label: "Register Courses", icon: <PiBookOpen />, action: 'register_courses' },
    { label: "Check Results", icon: <PiGraduationCap />, action: 'check_results' },
  ];

  const portalLinks = links.length > 0 ? links : defaultLinks;

  return (
    <div className="card blue dashboard-card dashboard-portal">
      <div className="card-head btn-primary">
        <p className="card-head-text">
          UCC Portal <span className="card-icon"><PiDoorOpenBold /></span>
        </p>
        <span className="status">{portalLinks.length.toString().padStart(2, '0')}</span>
      </div>
      <div className="card-contents">
        <div className="ucc">
          {portalLinks.map((link, index) => (
            <button 
              key={index} 
              className="portal-action-btn"
              onClick={() => handlePortalAction(link.action, link.url)}
            >
              <span className="portal-action-icon">{resolveIcon(link)}</span>
              <span className="portal-action-text">{link.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UccPortalCard;
