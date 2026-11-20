import { useState, useEffect, useMemo } from "react";
import { Helmet } from "react-helmet";
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../lib/AuthContext';
import { useData } from '../../lib/DataContext';
import AnnouncementCard from "./AnnouncementCard";
import FeesCard from "./FeesCard";
import AcademicsCard from "./AcademicsCard";
import UccPortalCard from "./UccPortalCard";
import SharetherCard from "./SharetherCard";
import Skeleton from "../../components/ui/Skeleton";
import { dashboardData, getTimeBasedGreeting } from "./dashboardData";
import "./Dashboard.css";

const getShortestColumnIndex = (columnHeights) => {
  let targetIndex = 0;
  for (let index = 1; index < columnHeights.length; index += 1) {
    if (columnHeights[index] < columnHeights[targetIndex]) {
      targetIndex = index;
    }
  }
  return targetIndex;
};

const distributeCardsIntoColumns = (cards, columnCount) => {
  const normalizedCount = Math.max(1, Number(columnCount) || 1);
  const columns = Array.from({ length: normalizedCount }, () => []);
  const columnHeights = Array.from({ length: normalizedCount }, () => 0);

  cards.forEach((card) => {
    const targetColumn = getShortestColumnIndex(columnHeights);
    columns[targetColumn].push(card);
    columnHeights[targetColumn] += Number(card?.estimatedHeight || 1);
  });

  return columns;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    announcements: apiAnnouncements, 
    fees: apiFees, 
    schedule: apiSchedule,
    isLoading 
  } = useData();
  
  const [greeting, setGreeting] = useState(getTimeBasedGreeting());
  const [columnCount, setColumnCount] = useState(() => {
    if (typeof window === "undefined") return 2;
    return window.innerWidth <= 768 ? 1 : 2;
  });

  // Update greeting based on current time
  useEffect(() => {
    const timeBasedGreeting = getTimeBasedGreeting();
    setGreeting(timeBasedGreeting);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const syncColumnCount = () => {
      setColumnCount(window.innerWidth <= 768 ? 1 : 2);
    };
    syncColumnCount();
    window.addEventListener("resize", syncColumnCount);
    return () => window.removeEventListener("resize", syncColumnCount);
  }, []);

  const liveAnnouncements = Array.isArray(apiAnnouncements) ? apiAnnouncements : [];
  const liveUnreadAnnouncements = liveAnnouncements.filter(
    (item) => !(item?.read || item?.isRead || item?.readAt)
  );
  const announcements = liveUnreadAnnouncements.length > 0
    ? liveAnnouncements
    : dashboardData.announcements;
  const unreadAnnouncements = announcements.filter(
    (item) => !(item?.read || item?.isRead || item?.readAt)
  );
  const fees = apiFees || null;
  const scheduleItems = Array.isArray(apiSchedule) ? apiSchedule : [];
  const lectures = scheduleItems.filter((item) => {
    const kind = String(item?.kind || "").toLowerCase();
    if (kind) return kind === "lecture";
    // Fallback for legacy payloads that did not include `kind`.
    return Boolean(item?.courseTitle || item?.courseName || item?.courseCode || item?.instructor);
  });
  const studySchedules = scheduleItems.filter((item) => {
    const kind = String(item?.kind || "").toLowerCase();
    if (kind) return kind === "study";
    return !(item?.courseTitle || item?.courseName || item?.courseCode || item?.instructor);
  });
  const totalAnnouncements = unreadAnnouncements.length;
  const portalLinks = [
    {
      label: "Register Courses",
      icon: "book",
      action: "register_courses"
    },
    {
      label: "Check Results",
      icon: "graduation",
      action: "check_results"
    }
  ];

  // Handle Sharether visit
  const handleVisitSharether = () => {
    window.open('https://sharether.com', '_blank', 'noopener,noreferrer');
  };

  // Handle user greeting click (optional - could go to profile)
  const handleUserClick = () => {
    navigate('/my-account');
  };

  // Format user display name
  const getUserDisplayName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName}`;
    }
    if (user?.lastName) {
      return user.lastName;
    }
    if (user?.firstName) {
      return user.firstName;
    }
    return "Student";
  };

  // Get user title
  const getUserTitle = () => {
    if (user?.title) return user.title;
    if (user?.gender === 'female') return 'Madam';
    return 'Sir';
  };

  const displayName = getUserDisplayName();
  const userTitle = getUserTitle();
  const hasFees = Boolean(fees?.total || fees?.paid || fees?.remaining);

  const skeletonCards = useMemo(
    () => [
      {
        id: "skeleton-announcements",
        estimatedHeight: 330,
        node: (
          <div
            className="card blue dashboard-card dashboard-announcements dashboard-skeleton-card"
            key="skeleton-announcements"
          >
            <div className="card-head">
              <Skeleton className="skeleton-head" style={{ height: 18, width: "46%" }} />
              <Skeleton className="skeleton-pill" style={{ height: 20, width: 34 }} />
            </div>
            <div className="card-contents">
              {[0, 1, 2].map((item) => (
                <div className="ind-content announcement-item" key={`announce-skeleton-${item}`}>
                  <Skeleton className="circle" style={{ height: 34, width: 34 }} />
                  <div className="announcement-main">
                    <div className="announcement-meta">
                      <Skeleton style={{ height: 12, width: 72 }} />
                      <Skeleton style={{ height: 12, width: 90 }} />
                    </div>
                    <Skeleton style={{ height: 12, width: "90%" }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      },
      {
        id: "skeleton-fees",
        estimatedHeight: 455,
        node: (
          <div className="card green dashboard-card dashboard-fees dashboard-skeleton-card" key="skeleton-fees">
            <div className="card-head">
              <Skeleton className="skeleton-head" style={{ height: 18, width: "36%" }} />
              <Skeleton className="skeleton-pill" style={{ height: 20, width: 68 }} />
            </div>
            <div className="fees-content">
              {[0, 1, 2].map((item) => (
                <div className={`fees-card ${item === 2 ? "total" : ""}`} key={`fees-skeleton-${item}`}>
                  <Skeleton style={{ height: 52, width: "100%" }} />
                  <Skeleton style={{ height: 12, width: 84 }} />
                </div>
              ))}
            </div>
            <div className="fees-actions">
              <Skeleton style={{ height: 36, width: "100%" }} />
              <Skeleton style={{ height: 36, width: "100%" }} />
            </div>
          </div>
        )
      },
      {
        id: "skeleton-academics",
        estimatedHeight: 420,
        node: (
          <div className="card red dashboard-card dashboard-academics dashboard-skeleton-card" key="skeleton-academics">
            <div className="card-head">
              <Skeleton className="skeleton-head" style={{ height: 18, width: "44%" }} />
              <Skeleton className="skeleton-pill" style={{ height: 20, width: 34 }} />
            </div>
            <div className="card-contents academics-split">
              {[0, 1].map((blockIndex) => (
                <section className="academics-block" key={`academics-block-skeleton-${blockIndex}`}>
                  <div className="academics-block-head">
                    <Skeleton style={{ height: 12, width: 110 }} />
                    <Skeleton style={{ height: 18, width: 24 }} />
                  </div>
                  <div className="ind-content each-lecture">
                    <div className="lecture">
                      <Skeleton className="circle" style={{ height: 34, width: 34 }} />
                      <Skeleton style={{ height: 12, width: 220 }} />
                    </div>
                    <Skeleton style={{ height: 18, width: 62 }} />
                  </div>
                </section>
              ))}
            </div>
          </div>
        )
      },
      {
        id: "skeleton-portal",
        estimatedHeight: 270,
        node: (
          <div className="card blue dashboard-card dashboard-portal dashboard-skeleton-card" key="skeleton-portal">
            <div className="card-head">
              <Skeleton className="skeleton-head" style={{ height: 18, width: "40%" }} />
              <Skeleton className="skeleton-pill" style={{ height: 20, width: 34 }} />
            </div>
            <div className="card-contents">
              <div className="ucc">
                <Skeleton style={{ height: 64, width: "100%" }} />
                <Skeleton style={{ height: 64, width: "100%" }} />
              </div>
            </div>
          </div>
        )
      },
      {
        id: "skeleton-sharether",
        estimatedHeight: 305,
        node: (
          <div className="card green dashboard-card dashboard-sharether dashboard-skeleton-card" key="skeleton-sharether">
            <div className="card-head">
              <Skeleton className="skeleton-head" style={{ height: 18, width: "38%" }} />
              <Skeleton className="skeleton-pill" style={{ height: 20, width: 34 }} />
            </div>
            <div className="card-contents">
              <div className="sharether ucc">
                <Skeleton style={{ height: 12, width: "94%" }} />
                <Skeleton style={{ height: 12, width: "86%" }} />
                <Skeleton style={{ height: 12, width: "68%" }} />
                <div className="sharether-actions">
                  <Skeleton style={{ height: 50, width: 180 }} />
                </div>
              </div>
            </div>
          </div>
        )
      }
    ],
    []
  );

  const dashboardCards = useMemo(() => {
    const academicsRows = Math.max(lectures.length, 1) + Math.max(studySchedules.length, 1);
    const academicsEstimatedHeight = Math.min(1300, Math.max(340, 230 + academicsRows * 76));
    const announcementsVisible = Math.min(totalAnnouncements, 3);
    const announcementsEstimatedHeight = 190 + announcementsVisible * 86 + (totalAnnouncements > 3 ? 50 : 0);

    return [
      {
        id: "announcements",
        estimatedHeight: announcementsEstimatedHeight,
        node: <AnnouncementCard key="announcements" announcements={announcements} />
      },
      {
        id: "fees",
        estimatedHeight: hasFees ? 540 : 260,
        node: <FeesCard key="fees" fees={fees} />
      },
      {
        id: "academics",
        estimatedHeight: academicsEstimatedHeight,
        node: <AcademicsCard key="academics" lectures={lectures} studySchedules={studySchedules} />
      },
      {
        id: "portal",
        estimatedHeight: 275,
        node: <UccPortalCard key="portal" links={portalLinks} />
      },
      {
        id: "sharether",
        estimatedHeight: 320,
        node: <SharetherCard key="sharether" onVisit={handleVisitSharether} />
      }
    ];
  }, [announcements, totalAnnouncements, fees, hasFees, lectures, studySchedules]);

  const cardsToRender = isLoading ? skeletonCards : dashboardCards;
  const cardColumns = useMemo(
    () => distributeCardsIntoColumns(cardsToRender, columnCount),
    [cardsToRender, columnCount]
  );

  return (
    <main className="main dashboard">
      <Helmet>
        <title>Dashboard | Howfar</title>
      </Helmet>
      
      <h1 className="page-head">Dashboard</h1>
      
      <div className="greeting">
        <span className="greeting-time">{greeting},</span>
        <span className="emoji">👋</span>
        <span 
          // className="name-title"
          onClick={handleUserClick}
          style={{ cursor: 'pointer' }}
        >
          <b>{userTitle}</b> 
        </span>
         {/* Add space between title and name */}
        <span 
          // className="greeting-name"
          onClick={handleUserClick}
          style={{ cursor: 'pointer' }}
        >
          <b>{displayName}</b>.
        </span>
        <span> Have a glance of what's happening in your college.</span>
      </div>
      
      <hr />

      <div className="cards">
        {cardColumns.map((columnItems, columnIndex) => (
          <div className="cards-column" key={`cards-column-${columnIndex}`}>
            {columnItems.map((item) => item.node)}
          </div>
        ))}
      </div>
    </main>
  );
}
