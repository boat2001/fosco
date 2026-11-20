import { PiChatCircleDots, PiChatTextBold, PiMegaphone } from "react-icons/pi";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import EmptyState from "../../components/ui/EmptyState";
import { useData } from "../../lib/DataContext";
import AnnouncementModal from "../Announcements/AnnouncementModal";

const AnnouncementCard = ({ announcements = [] }) => {
  const navigate = useNavigate();
  const { markAnnouncementAsRead } = useData();
  const [activeAnnouncement, setActiveAnnouncement] = useState(null);
  const [pendingReadId, setPendingReadId] = useState(null);

  const unreadAnnouncements = announcements.filter(
    (item) => !(item?.read || item?.isRead || item?.readAt)
  );
  const displayedAnnouncements = unreadAnnouncements.slice(0, 3);
  const remainingCount = Math.max(
    unreadAnnouncements.length - displayedAnnouncements.length,
    0
  );

  const handleViewAll = () => {
    navigate("/announcements");
  };

  const handleAnnouncementClick = (announcement) => {
    if (!announcement?.id) return;
    setActiveAnnouncement({
      ...announcement,
      title: announcement.title || announcement.text || "Announcement",
      message: announcement.message || announcement.text || "",
      date:
        announcement.date ||
        announcement.timestamp ||
        new Date().toLocaleDateString("en-GB"),
      timeAgo: announcement.timeAgo || announcement.time || announcement.timestamp || "Just now",
      views: Number(announcement.views || 0),
      likes: Number(announcement.likes || 0)
    });
    setPendingReadId(announcement.id);
  };

  const handleCloseAnnouncementModal = () => {
    const targetId = pendingReadId;
    setActiveAnnouncement(null);
    setPendingReadId(null);
    if (targetId) {
      void markAnnouncementAsRead(targetId);
    }
  };

  return (
    <div className="card blue dashboard-card dashboard-announcements">
      <div className="card-head">
        <p className="card-head-text">
          Announcements <span className="card-icon"><PiChatTextBold /></span>
        </p>
        <span className="status">{unreadAnnouncements.length}</span>
      </div>
      <div className="card-contents">
        {displayedAnnouncements.length === 0 ? (
          <EmptyState
            icon={<PiMegaphone />}
            title="No new announcements"
            message="When your college posts updates, they'll appear here."
          />
        ) : (
          <>
            {displayedAnnouncements.map((announcement, index) => (
              <div
                key={announcement.id || index}
                className="ind-content announcement-item clickable-card-item"
                onClick={() => handleAnnouncementClick(announcement)}
              >
                <span className="icons"><PiChatCircleDots /></span>
                <div className="announcement-main">
                  <div className="announcement-meta">
                    <span className="announcement-source">{announcement.source || "Notice"}</span>
                    {announcement.timestamp && (
                      <span className="announced-time">{announcement.timestamp}</span>
                    )}
                  </div>
                  <span className="announced-text">{announcement.text}</span>
                </div>
              </div>
            ))}
            {remainingCount > 0 && (
              <div
                className="ind-content other-announcements announcement-more clickable-card-item"
                onClick={handleViewAll}
              >
                +&nbsp; <span className="num-notification">{remainingCount}&nbsp;</span> more......
              </div>
            )}
          </>
        )}
      </div>
      {activeAnnouncement && (
        <AnnouncementModal
          announcement={activeAnnouncement}
          onClose={handleCloseAnnouncementModal}
        />
      )}
    </div>
  );
};

export default AnnouncementCard;
