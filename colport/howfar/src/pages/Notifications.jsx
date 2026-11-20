import { useEffect, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Helmet } from "react-helmet";
import { useNavigate, useLocation } from "react-router-dom";
import { PiBellRinging, PiBellRingingFill, PiCheckCircle, PiChecks, PiBellSimple, PiX } from "react-icons/pi";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useData } from "../lib/DataContext";
import "./Notifications.css";

const getAccent = (type) => {
  switch (type) {
    case "success":
      return "#22c55e";
    case "error":
      return "#dc2626";
    case "warning":
      return "#f97316";
    default:
      return "#0ea5e9";
  }
};

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "short"
  });
};

const toCleanString = (value) => String(value || "").trim();
const toSentenceCase = (value, fallback) => {
  const normalized = toCleanString(value).replace(/[_-]+/g, " ");
  if (!normalized) return fallback;
  return normalized
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const extractIdFromActionUrl = (actionUrl, segment) => {
  const value = toCleanString(actionUrl);
  if (!value) return "";

  const escaped = segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pathMatch = value.match(new RegExp(`${escaped}/([^/?#]+)`, "i"));
  if (pathMatch?.[1]) return pathMatch[1];

  const hashMatch = value.match(new RegExp(`${escaped}-([^/?#]+)`, "i"));
  if (hashMatch?.[1]) return hashMatch[1];

  return "";
};

const getPriorityTone = (priority) => {
  const value = toCleanString(priority).toLowerCase();
  if (value === "high") return "high";
  if (value === "low") return "low";
  return "medium";
};

const getTypeTone = (type) => {
  const value = toCleanString(type).toLowerCase();
  if (value === "success") return "success";
  if (value === "error") return "error";
  if (value === "warning") return "warning";
  return "info";
};

export default function Notifications() {
  const { userNotifications, markNotificationAsRead, isLoading } = useData();
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [activeNotification, setActiveNotification] = useState(null);
  const notifications = userNotifications || [];
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );
  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !item.read),
    [notifications]
  );
  const readNotifications = useMemo(
    () => notifications.filter((item) => item.read),
    [notifications]
  );

  const handleMarkAll = async () => {
    if (!unreadCount) return;
    setIsMarkingAll(true);
    const promises = notifications
      .filter((item) => !item.read)
      .map((notification) =>
        markNotificationAsRead(notification.id || notification._id)
      );
    await Promise.all(promises);
    setIsMarkingAll(false);
  };

  const handleOpen = useCallback(
    (notification) => {
      if (notification?.isAnnouncementReminder) {
        const actionUrl = toCleanString(notification?.actionUrl);
        const announcementId =
          extractIdFromActionUrl(actionUrl, "announcements") ||
          extractIdFromActionUrl(actionUrl, "announcement");
        if (announcementId) {
          navigate(`/announcements#announcement-${announcementId}`, {
            state: { openAnnouncementId: String(announcementId) }
          });
          return;
        }
        navigate("/announcements");
        return;
      }

      markNotificationAsRead(notification.id || notification._id);
      setActiveNotification({ ...notification, read: true });
    },
    [markNotificationAsRead, navigate]
  );
  const handleCloseModal = () => setActiveNotification(null);

  const handleNavigateFromModal = () => {
    const actionUrl = toCleanString(activeNotification?.actionUrl);
    if (!actionUrl) return;

    const announcementId =
      extractIdFromActionUrl(actionUrl, "announcements") ||
      extractIdFromActionUrl(actionUrl, "announcement");
    if (announcementId) {
      navigate(`/announcements#announcement-${announcementId}`, {
        state: { openAnnouncementId: String(announcementId) }
      });
      setActiveNotification(null);
      return;
    }

    const notificationId =
      extractIdFromActionUrl(actionUrl, "notifications") ||
      extractIdFromActionUrl(actionUrl, "notification");
    if (notificationId) {
      navigate("/notifications", {
        state: { openNotificationId: String(notificationId) }
      });
      setActiveNotification(null);
      return;
    }

    navigate(actionUrl);
    setActiveNotification(null);
  };

  useEffect(() => {
    const stateTargetId = location.state?.openNotificationId;
    const hashValue = toCleanString(location.hash).replace(/^#/, "");
    const hashTargetId = hashValue.startsWith("notification-")
      ? hashValue.replace("notification-", "")
      : hashValue;
    const targetId = stateTargetId || hashTargetId;

    if (!targetId || !notifications.length) return;
    const target = notifications.find((item) => String(item.id || item._id) === String(targetId));
    if (!target) return;
    setActiveNotification(target);
    markNotificationAsRead(target.id || target._id);
    navigate(location.pathname, { replace: true, state: {}, hash: "" });
  }, [location.state, location.hash, location.pathname, notifications, markNotificationAsRead, navigate]);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const layoutBody = document.querySelector(".layout-body");
    const mainContent = document.querySelector(".ad-main-content");
    layoutBody?.classList.add("page-no-inner-scroll");
    mainContent?.classList.add("page-no-inner-scroll");
    return () => {
      layoutBody?.classList.remove("page-no-inner-scroll");
      mainContent?.classList.remove("page-no-inner-scroll");
    };
  }, []);

  useEffect(() => {
    if (!activeNotification || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        handleCloseModal();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [activeNotification]);

  return (
    <main className="main notifications">
      <Helmet>
        <title>Notifications | Howfar</title>
      </Helmet>

      <div className="notifications-header">
        <h1 className="page-head">Notifications</h1>
        <button
          className="notifications-mark-all"
          onClick={handleMarkAll}
          disabled={!unreadCount || isMarkingAll}
        >
          <PiCheckCircle />
          {isMarkingAll ? "Marking..." : `Mark all as read (${unreadCount})`}
        </button>
      </div>

      <div className="greeting">
        <span>Stay up to date with announcements, approvals, and account activity.</span>
      </div>

      <hr />

      <section className="containers notifications-sections">
        <section className="container notification-section notifications-unread">
          <div className="container-head">
            <span className="head-text">
              <span className="head-icon"><PiBellRinging /></span>
              Unread
            </span>
            <span className="status">{isLoading ? "..." : unreadNotifications.length}</span>
          </div>

          <div className="notification-items">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="notification-card skeleton-card">
                  <Skeleton style={{ width: "44px", height: "44px", borderRadius: 12 }} />
                  <div style={{ flex: 1 }}>
                    <Skeleton style={{ width: "60%", height: 12, marginBottom: 6 }} />
                    <Skeleton style={{ width: "80%", height: 10 }} />
                  </div>
                </div>
              ))
            ) : unreadNotifications.length === 0 ? (
              <EmptyState
                icon={<PiBellSimple />}
                title="No unread notifications"
                message="You're all caught up."
              />
            ) : (
              unreadNotifications.map((notification) => (
                <article
                  key={notification.id || notification._id || notification.reference}
                  className="notification-card unread"
                  onClick={() => handleOpen(notification)}
                >
                  <div
                    className="notification-accent"
                    style={{ backgroundColor: getAccent(notification.type) }}
                  >
                    <PiBellRingingFill />
                  </div>
                  <div className="notification-body">
                    <p className="notification-title">{notification.title || notification.message}</p>
                    <p className="notification-subtitle">{notification.description || notification.summary}</p>
                    <span className="notification-time">{formatTime(notification.time || notification.createdAt)}</span>
                  </div>
                  <span className="notification-dot" />
                </article>
              ))
            )}
          </div>
        </section>

        <section className="container notification-section notifications-read">
          <div className="container-head">
            <span className="head-text">
              <span className="head-icon"><PiChecks /></span>
              Read
            </span>
            <span className="status">{isLoading ? "..." : readNotifications.length}</span>
          </div>

          <div className="notification-items">
            {isLoading ? (
              Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className="notification-card skeleton-card">
                  <Skeleton style={{ width: "44px", height: "44px", borderRadius: 12 }} />
                  <div style={{ flex: 1 }}>
                    <Skeleton style={{ width: "56%", height: 12, marginBottom: 6 }} />
                    <Skeleton style={{ width: "74%", height: 10 }} />
                  </div>
                </div>
              ))
            ) : readNotifications.length === 0 ? (
              <EmptyState
                icon={<PiBellSimple />}
                title="No read notifications"
                message="Opened notifications will appear here."
              />
            ) : (
              readNotifications.map((notification) => (
                <article
                  key={notification.id || notification._id || notification.reference}
                  className="notification-card read"
                  onClick={() => handleOpen(notification)}
                >
                  <div
                    className="notification-accent"
                    style={{ backgroundColor: getAccent(notification.type) }}
                  >
                    <PiBellRingingFill />
                  </div>
                  <div className="notification-body">
                    <p className="notification-title">{notification.title || notification.message}</p>
                    <p className="notification-subtitle">{notification.description || notification.summary}</p>
                    <span className="notification-time">{formatTime(notification.time || notification.createdAt)}</span>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </section>

    {activeNotification && typeof document !== "undefined" && createPortal(
      <div className="notification-modal-overlay" onClick={handleCloseModal}>
        <div
          className="notification-modal"
          onClick={(event) => event.stopPropagation()}
        >
          <header className="notification-modal-header">
            <div className="notification-modal-head-row">
              <p className="notification-modal-kicker">Notification details</p>
              <button className="modal-close" onClick={handleCloseModal} aria-label="Close">
                <PiX />
              </button>
            </div>
            <h3>{activeNotification.title || "Notification"}</h3>
            <p className="notification-modal-subhead">
              {formatTime(activeNotification.time || activeNotification.createdAt) || "Just now"}
            </p>
          </header>

          <div className="notification-modal-tags">
            <span className={`notification-modal-tag priority-${getPriorityTone(activeNotification.priority)}`}>
              Priority: {toSentenceCase(activeNotification.priority, "Medium")}
            </span>
            <span className={`notification-modal-tag type-${getTypeTone(activeNotification.type)}`}>
              Type: {toSentenceCase(activeNotification.type, "Info")}
            </span>
            <span className="notification-modal-tag neutral">
              Status: {activeNotification.read ? "Read" : "Unread"}
            </span>
          </div>

          <div className="notification-modal-body">
            <p className="modal-description">
              {(activeNotification.description || activeNotification.message || "").trim()}
            </p>

            <div className="modal-details">
              <div className="modal-detail-item">
                <strong>Reference</strong>
                <span>{activeNotification.id || activeNotification._id || "N/A"}</span>
              </div>
              <div className="modal-detail-item">
                <strong>Action</strong>
                <span>{activeNotification.actionUrl ? "Available" : "None"}</span>
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button className="modal-secondary-btn" onClick={handleCloseModal}>
              Close
            </button>
            {activeNotification.actionUrl && (
              <button className="modal-action-btn" onClick={handleNavigateFromModal}>
                Go to related page
              </button>
            )}
          </div>
        </div>
      </div>,
      document.body
    )}
  </main>
);
}
