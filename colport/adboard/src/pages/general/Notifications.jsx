import { useEffect, useMemo, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { Helmet } from "react-helmet";
import {
  MdNotificationsActive,
  MdDoneAll,
  MdPriorityHigh,
  MdSearch,
  MdAccessTime,
  MdCampaign,
  MdClose,
} from "react-icons/md";
import PageHeader from "../../components/ui/PageHeader";
import Skeleton from "../../components/ui/Skeleton";
import { api, safeRequest } from "../../lib/api";
import { toList } from "../../lib/dashboard-data";
import {
  sortNotifications,
  summarizeNotifications,
  formatRelativeNotificationTime,
} from "../../lib/notifications";
import { useAuth } from "../../lib/auth-context";
import { filterNotificationsForRole } from "../../lib/role-scope";
import "../GeneralModules.css";
import "./Notifications.css";

const formatFullDate = (isoDate) => {
  if (!isoDate) return "Just now";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizePriority = (value) => {
  const priority = String(value || "normal").toLowerCase();
  if (priority === "high") return "high";
  if (priority === "low") return "low";
  return "normal";
};

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [readFilter, setReadFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [activeNotification, setActiveNotification] = useState(null);

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError("");

    const { data, error: loadError } = await safeRequest(() =>
      api.get("/notifications", { scope: "admin" })
    );

    if (data) {
      setNotifications(sortNotifications(toList(data)));
    } else {
      setNotifications([]);
      setError(loadError || "Could not load notifications.");
    }

    if (silent) {
      setIsRefreshing(false);
    } else {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      loadNotifications({ silent: true });
    }, 20000);

    const handleFocus = () => loadNotifications({ silent: true });
    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadNotifications]);

  const activeRole = useMemo(
    () => user?.activeRole || user?.mainRole || null,
    [user?.activeRole, user?.mainRole]
  );

  const scopedNotifications = useMemo(
    () => filterNotificationsForRole(notifications, activeRole),
    [notifications, activeRole]
  );

  const stats = useMemo(() => summarizeNotifications(scopedNotifications), [scopedNotifications]);

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(scopedNotifications.map((item) => String(item.category || "").trim()).filter(Boolean))
      ).sort((left, right) => left.localeCompare(right)),
    [scopedNotifications]
  );

  const filteredNotifications = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return sortNotifications(scopedNotifications).filter((item) => {
      const combined = `${item.title} ${item.message} ${item.module} ${item.category}`.toLowerCase();
      const matchesQuery = !normalizedQuery || combined.includes(normalizedQuery);
      const matchesCategory =
        categoryFilter === "all" || String(item.category || "").trim() === categoryFilter;
      const matchesRead =
        readFilter === "all" ||
        (readFilter === "read" && item.read) ||
        (readFilter === "unread" && !item.read);

      return matchesQuery && matchesCategory && matchesRead;
    });
  }, [categoryFilter, query, readFilter, scopedNotifications]);

  const unreadNotifications = useMemo(
    () => filteredNotifications.filter((item) => !item.read),
    [filteredNotifications]
  );

  const readNotifications = useMemo(
    () => filteredNotifications.filter((item) => item.read),
    [filteredNotifications]
  );

  const handleMarkOneRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((item) => {
        const itemId = item.id || item._id;
        return String(itemId) === String(id) ? { ...item, read: true } : item;
      })
    );
    await safeRequest(() => api.patch(`/notifications/${id}/read`));
  }, []);

  const handleOpenNotification = useCallback(
    (item) => {
      const itemId = item.id || item._id;
      if (!itemId) return;

      if (!item.read) {
        handleMarkOneRead(itemId);
      }

      setActiveNotification({ ...item, read: true });
    },
    [handleMarkOneRead]
  );

  const handleMarkAllRead = async () => {
    if (stats.unread === 0) return;
    const scopedIds = new Set(scopedNotifications.map((item) => String(item.id || item._id)));
    setNotifications((prev) =>
      prev.map((item) => {
        const itemId = String(item.id || item._id || "");
        return scopedIds.has(itemId) ? { ...item, read: true } : item;
      })
    );
    await safeRequest(() => api.post("/notifications/read-all", { scope: "admin" }));
  };

  useEffect(() => {
    if (!activeNotification || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setActiveNotification(null);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [activeNotification]);

  const renderNotificationCard = (item, section) => {
    const itemId = item.id || item._id || `${section}-${item.title}`;
    const priority = normalizePriority(item.priority);

    return (
      <button
        type="button"
        key={itemId}
        className={`notification-row ${section} priority-${priority}`}
        onClick={() => handleOpenNotification(item)}
      >
        <div className="notification-row-top">
          <h3>{item.title || "Notification"}</h3>
          <span className={`priority-pill ${priority}`}>{priority}</span>
        </div>

        <p className="notification-row-message">{item.message || "No additional details available."}</p>

        <div className="notification-row-meta">
          <span>{item.module || "General"}</span>
          <span className="meta-divider">|</span>
          <span>{item.category || "Update"}</span>
          <span className="meta-divider">|</span>
          <span className="time-chip">
            <MdAccessTime />
            {formatRelativeNotificationTime(item.createdAt)}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="notifications-page general-module-page-shell">
      <Helmet>
        <title>Notifications | Adboard</title>
      </Helmet>

      <PageHeader
        title="Notifications"
        actions={(
          <>
            <button
              type="button"
              className="notifications-action-btn"
              onClick={() => loadNotifications({ silent: true })}
              disabled={isLoading || isRefreshing}
            >
              <MdNotificationsActive />
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
            <button
              type="button"
              className="notifications-action-btn"
              onClick={handleMarkAllRead}
              disabled={stats.unread === 0}
            >
              <MdDoneAll />
              Mark all as read
            </button>
          </>
        )}
      />

      <section className="notifications-stats-grid">
        <article className="notification-stat-card">
          <span className="stat-icon"><MdNotificationsActive /></span>
          <div>
            <p className="stat-label">Total</p>
            <p className="stat-value">{stats.total}</p>
          </div>
        </article>

        <article className="notification-stat-card">
          <span className="stat-icon read"><MdDoneAll /></span>
          <div>
            <p className="stat-label">Read</p>
            <p className="stat-value">{stats.read}</p>
          </div>
        </article>

        <article className="notification-stat-card">
          <span className="stat-icon unread"><MdCampaign /></span>
          <div>
            <p className="stat-label">Unread</p>
            <p className="stat-value">{stats.unread}</p>
          </div>
        </article>
      </section>

      <section className="notifications-toolbar">
        <label className="notifications-search">
          <MdSearch />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notifications..."
          />
        </label>
        <select
          className="notifications-filter-select"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="all">All categories</option>
          {categoryOptions.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          className="notifications-filter-select"
          value={readFilter}
          onChange={(event) => setReadFilter(event.target.value)}
        >
          <option value="all">Read and unread</option>
          <option value="unread">Unread only</option>
          <option value="read">Read only</option>
        </select>
        {error && <p className="notifications-load-error">{error}</p>}
      </section>

      <section className="notifications-columns">
        <article className="notifications-column unread-column">
          <header className="column-head">
            <h2>Unread</h2>
            <span className="count-pill unread">{isLoading ? "..." : unreadNotifications.length}</span>
          </header>

          <div className="column-list">
            {isLoading ? (
              [0, 1, 2].map((item) => (
                <div key={`unread-skeleton-${item}`} className="notification-row skeleton-row">
                  <Skeleton style={{ width: "58%", height: 14, marginBottom: 8 }} />
                  <Skeleton style={{ width: "90%", height: 12, marginBottom: 8 }} />
                  <Skeleton style={{ width: "72%", height: 11 }} />
                </div>
              ))
            ) : unreadNotifications.length === 0 ? (
              <div className="notifications-empty-state">
                <h3>No unread notifications</h3>
                <p>New alerts will appear here.</p>
              </div>
            ) : (
              unreadNotifications.map((item) => renderNotificationCard(item, "unread"))
            )}
          </div>
        </article>

        <article className="notifications-column read-column">
          <header className="column-head">
            <h2>Read</h2>
            <span className="count-pill read">{isLoading ? "..." : readNotifications.length}</span>
          </header>

          <div className="column-list">
            {isLoading ? (
              [0, 1].map((item) => (
                <div key={`read-skeleton-${item}`} className="notification-row skeleton-row">
                  <Skeleton style={{ width: "52%", height: 14, marginBottom: 8 }} />
                  <Skeleton style={{ width: "86%", height: 12, marginBottom: 8 }} />
                  <Skeleton style={{ width: "66%", height: 11 }} />
                </div>
              ))
            ) : readNotifications.length === 0 ? (
              <div className="notifications-empty-state">
                <h3>No read notifications</h3>
                <p>Opened notifications will show here.</p>
              </div>
            ) : (
              readNotifications.map((item) => renderNotificationCard(item, "read"))
            )}
          </div>
        </article>
      </section>

      {activeNotification && typeof document !== "undefined" && createPortal(
        <div className="notification-modal-overlay" onClick={() => setActiveNotification(null)}>
          <section
            className="notification-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="notification-modal-top">
              <span className={`priority-pill ${normalizePriority(activeNotification.priority)}`}>
                {normalizePriority(activeNotification.priority)}
              </span>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setActiveNotification(null)}
                aria-label="Close notification"
              >
                <MdClose />
              </button>
            </div>

            <h3 id="notification-modal-title">
              {activeNotification.title || "Notification"}
            </h3>
            <p className="notification-modal-message">
              {activeNotification.message || "No additional details available for this notification."}
            </p>

            <div className="notification-modal-meta-grid">
              <div className="modal-meta-card">
                <span>Module</span>
                <strong>{activeNotification.module || "General"}</strong>
              </div>
              <div className="modal-meta-card">
                <span>Category</span>
                <strong>{activeNotification.category || "Update"}</strong>
              </div>
              <div className="modal-meta-card">
                <span>Received</span>
                <strong>{formatFullDate(activeNotification.createdAt)}</strong>
              </div>
              <div className="modal-meta-card">
                <span>Status</span>
                <strong>{activeNotification.read ? "Read" : "Unread"}</strong>
              </div>
            </div>

            <div className="notification-modal-actions">
              <button
                type="button"
                className="modal-secondary-btn"
                onClick={() => setActiveNotification(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>,
        document.body
      )}
    </div>
  );
}
