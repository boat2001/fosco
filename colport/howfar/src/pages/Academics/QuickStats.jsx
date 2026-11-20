import {
  PiSquaresFour,
  PiChalkboardTeacher,
  PiCalendarDots,
  PiBookOpen
} from "react-icons/pi";
import Skeleton from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";

const ICON_MAP = {
  lecture: { Icon: PiChalkboardTeacher, variant: "lecture" },
  lectures: { Icon: PiChalkboardTeacher, variant: "lecture" },
  study: { Icon: PiCalendarDots, variant: "study" },
  studies: { Icon: PiCalendarDots, variant: "study" },
  "study sessions": { Icon: PiCalendarDots, variant: "study" },
  library: { Icon: PiBookOpen, variant: "library" },
  "library resources": { Icon: PiBookOpen, variant: "library" }
};

const normalizeKey = (value) => String(value || "").trim().toLowerCase();

const resolveIconMeta = (link = {}) => {
  const iconKey = normalizeKey(link.icon);
  const labelKey = normalizeKey(link.label);
  const meta = ICON_MAP[iconKey] || ICON_MAP[labelKey] || null;
  return meta || { Icon: PiSquaresFour, variant: "default" };
};

export default function QuickStats({ quickLinks, isLoading }) {
  if (isLoading) {
    return (
      <div className="academic-quick-stats">
        {[0, 1, 2].map((item) => (
          <div key={item} className="quick-stat-card">
            <Skeleton variant="circle" style={{ width: 48, height: 48 }} />
            <div style={{ flex: 1 }}>
              <Skeleton className="skeleton-line" style={{ width: "70%", height: 10 }} />
              <Skeleton className="skeleton-line" style={{ width: "40%", height: 14, marginTop: 6 }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!quickLinks || quickLinks.length === 0) {
    return (
      <EmptyState
        icon={<PiSquaresFour />}
        title="No quick stats yet"
        message="Your academic shortcuts will appear here."
      />
    );
  }

  const visibleQuickLinks = quickLinks.slice(0, 3);

  return (
    <div className="academic-quick-stats">
      {visibleQuickLinks.map((link, index) => {
        const { Icon, variant } = resolveIconMeta(link);
        return (
          <div className={`quick-stat-card quick-stat-card--${variant}`} key={index}>
            <span className={`quick-stat-icon quick-stat-icon--${variant}`}>
              <Icon />
            </span>
            <div className="quick-stat-info">
              <span className="quick-stat-label" title={link.label}>{link.label}</span>
              <span className="quick-stat-count">{link.count}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

