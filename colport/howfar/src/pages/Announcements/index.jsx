import { Helmet } from "react-helmet";
import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PiBellRinging, PiChecks, PiMegaphone } from "react-icons/pi";
import AnnouncementItem from "./AnnouncementItem";
import AnnouncementModal from "./AnnouncementModal";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "./Announcements.css";
import { api, safeRequest } from "../../lib/api";

export default function Announcements() {
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const [announcementsData, setAnnouncementsData] = useState({
    justIn: [],
    read: []
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showAllRead, setShowAllRead] = useState(false);

  const formatTimeAgo = (value) => {
    if (!value) return "";
    const date = new Date(value);
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} minutes ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    return `${days} days ago`;
  };

  const normalizeAnnouncement = (item) => {
    const attachments = Array.isArray(item.attachments) ? item.attachments : [];
    const fallbackCount = Number(item.attachmentsCount || 0);
    return {
      attachments,
      attachmentsCount: attachments.length || (Number.isFinite(fallbackCount) ? fallbackCount : 0),
    id: item.id || item._id,
    text: item.summary || item.title || "Announcement",
    source: item.source || item.author || "College",
    time: formatTimeAgo(item.createdAt || item.publishedAt),
    title: item.title || "Announcement",
    message: item.message || item.body || item.summary || "",
    date: item.date || new Date(item.createdAt || Date.now()).toLocaleDateString('en-GB'),
    timeAgo: formatTimeAgo(item.createdAt || item.publishedAt),
    views: item.views || 0,
      likes: item.likes || 0,
      isRead: Boolean(item.readAt || item.isRead)
    };
  };

  useEffect(() => {
    const loadAnnouncements = async () => {
      setIsLoading(true);
      setError("");
      const { data, error: loadError } = await safeRequest(() =>
        api.get("/announcements/feed")
      );
      if (data) {
        const list = Array.isArray(data) ? data : data.items || data.data || [];
        const normalized = list.map(normalizeAnnouncement);
        setAnnouncementsData({
          justIn: normalized.filter((item) => !item.isRead),
          read: normalized.filter((item) => item.isRead)
        });
      } else if (loadError) {
        setError(loadError);
        setAnnouncementsData({ justIn: [], read: [] });
      }
      setIsLoading(false);
    };
    loadAnnouncements();
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const stateTargetId = String(location.state?.openAnnouncementId || "").trim();
    const rawHash = location.hash || "";
    const hash = rawHash.replace("#", "").trim();
    const hashTargetId = hash
      ? hash.startsWith("announcement-")
        ? hash.replace("announcement-", "")
        : hash
      : "";
    const targetId = stateTargetId || hashTargetId;
    if (!targetId) return;

    const all = [...announcementsData.justIn, ...announcementsData.read];
    const found = all.find((item) => String(item.id) === String(targetId));
    if (found) {
      setShowAllRead(true);
      handleAnnouncementClick(found);
      navigate(location.pathname, { replace: true, state: {}, hash: "" });
      return;
    }

    const node = document.getElementById(hash);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
      navigate(location.pathname, { replace: true, state: {}, hash: "" });
    }
  }, [
    announcementsData.justIn,
    announcementsData.read,
    location.hash,
    location.state,
    location.pathname,
    navigate,
    isLoading
  ]);

  const displayedRead = showAllRead
    ? announcementsData.read
    : announcementsData.read.slice(0, 5);

  const handleAnnouncementClick = async (announcement) => {
    setSelectedAnnouncement(announcement);
    if (!announcement?.id) return;
    const { error } = await safeRequest(() =>
      api.post(`/announcements/${announcement.id}/read`)
    );
    if (error) return;
    setAnnouncementsData((prev) => ({
      justIn: prev.justIn.filter((item) => item.id !== announcement.id),
      read: [{ ...announcement, isRead: true }, ...prev.read]
    }));
  };

  const handleCloseModal = () => {
    setSelectedAnnouncement(null);
  };

  return (
    <main className="main announcements">
      <Helmet>
        <title>Announcements | Howfar</title>
      </Helmet>

      <div className="announcements-header">
        <h1 className="page-head">Announcements</h1>
      </div>

      <div className="greeting">
        <span>Stay updated with campus notices, deadlines, and official updates.</span>
      </div>

      <hr />

      <div className="containers announcement-sections">
        {error && (
          <div className="announcement-error">
            <p>{error}</p>
          </div>
        )}
        {/* Just In Section */}
        <div className="just-in container announcement-section">
          <div className="container-head">
            <span className="head-text">
              <span className="head-icon"><PiBellRinging /></span>
              Just In
            </span>
            <span className="status">{isLoading ? "..." : announcementsData.justIn.length}</span>
          </div>

          <div className="announcement-items">
            {isLoading ? (
              <div className="announcement-skeleton">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="announcement-skeleton-item">
                    <Skeleton className="skeleton-line" style={{ width: "80%", height: 12 }} />
                    <Skeleton className="skeleton-line" style={{ width: "60%", height: 12 }} />
                    <Skeleton className="skeleton-pill" style={{ width: "40%", height: 18 }} />
                  </div>
                ))}
              </div>
            ) : error ? (
              <EmptyState
                icon={<PiMegaphone />}
                title="Unable to load announcements"
                message={error}
              />
            ) : announcementsData.justIn.length === 0 ? (
              <EmptyState
                icon={<PiMegaphone />}
                title="No new announcements"
                message="When your college posts updates, they'll appear here."
              />
            ) : (
              announcementsData.justIn.map((announcement) => (
                <AnnouncementItem
                  key={announcement.id}
                  announcement={announcement}
                  onClick={handleAnnouncementClick}
                />
              ))
            )}
          </div>
        </div>

        {/* Read Section */}
        <div className="read container announcement-section">
          <div className="container-head">
            <span className="head-text">
              <span className="head-icon"><PiChecks /></span>
              Read
            </span>
            <span className="status">{isLoading ? "..." : announcementsData.read.length}</span>
          </div>

          <div className="announcement-items">
            {isLoading ? (
              <div className="announcement-skeleton">
                {[0, 1].map((item) => (
                  <div key={item} className="announcement-skeleton-item">
                    <Skeleton className="skeleton-line" style={{ width: "80%", height: 12 }} />
                    <Skeleton className="skeleton-line" style={{ width: "60%", height: 12 }} />
                    <Skeleton className="skeleton-pill" style={{ width: "40%", height: 18 }} />
                  </div>
                ))}
              </div>
            ) : error ? (
              <EmptyState
                icon={<PiMegaphone />}
                title="Unable to load announcements"
                message={error}
              />
            ) : announcementsData.read.length === 0 ? (
              <EmptyState
                icon={<PiMegaphone />}
                title="No read announcements"
                message="Open an announcement to see it listed here."
              />
            ) : (
              displayedRead.map((announcement) => (
                <AnnouncementItem
                  key={announcement.id}
                  announcement={announcement}
                  onClick={handleAnnouncementClick}
                />
              ))
            )}
          </div>

          {!isLoading && !error && announcementsData.read.length > 5 && (
            <button className="load-more" onClick={() => setShowAllRead((prev) => !prev)}>
              {showAllRead ? "Show less" : "Load more"}
            </button>
          )}
        </div>
      </div>

      {/* Modal for Announcement Details */}
      {selectedAnnouncement && (
        <AnnouncementModal
          announcement={selectedAnnouncement}
          onClose={handleCloseModal}
        />
      )}
    </main>
  );
}


