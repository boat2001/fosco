import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth-context";
import Logout from "../Logout";
import AppSwitcher from "./AppSwitcher";
import { FaBell, FaUserCircle, FaUserAlt } from "react-icons/fa";
import { PiSidebar } from "react-icons/pi";
import {
  MdSwapHoriz,
  MdCheck,
  MdOutlineNotifications,
  MdOutlineSettings,
  MdAccessTime,
  MdClose,
} from "react-icons/md";
import {
  getRoleDisplayNameFromUser,
  getUserDisplayName,
  rolesTitles,
  resolveCollegeInfo,
  roleDefaultRoutes,
} from "../../lib/Utils";
import {
  notificationSeed,
  sortNotifications,
  summarizeNotifications,
  formatRelativeNotificationTime,
} from "../../lib/notifications";
import { filterNotificationsForRole } from "../../lib/role-scope";
import { api, safeRequest } from "../../lib/api";
import { toList } from "../../lib/dashboard-data";
import "./Header.css";

const NOTIFICATION_POLL_MS = 25000;
const DISABLED_ROLE_SWITCHES = new Set(["lecturer"]);

const formatNotificationDateTime = (isoDate) => {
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

const getNotificationId = (notification) =>
  String(
    notification?.id ||
    notification?._id ||
    notification?.reference ||
    `${notification?.createdAt || "unknown-time"}-${notification?.title || "notification"}`
  );

const playNotificationTone = () => {
  if (typeof window === "undefined") return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    const audioCtx = new AudioContextClass();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(920, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.11, audioCtx.currentTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.28);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.28);
    oscillator.onended = () => {
      audioCtx.close().catch(() => {});
    };
  } catch {
    // Ignore audio playback errors
  }
};

const showSystemNotification = (notification) => {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  const native = new Notification(notification.title || "New notification", {
    body: notification.message || "You have a new update.",
    tag: `adboard-${getNotificationId(notification)}`,
  });
  native.onclick = () => {
    window.focus();
    native.close();
  };
};

const Header = ({
  onToggleSidebar,
  toggleButtonRef,
  isSidebarOpen,
  isMobile,
  sidebarMode = "expanded",
  sidebarControlOpen = false,
  onCloseSidebarControl,
  onSelectSidebarMode,
}) => {
  const { user, switchRole } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeNotification, setActiveNotification] = useState(null);
  const [liveAlerts, setLiveAlerts] = useState([]);

  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const sidebarControlRef = useRef(null);
  const alertTimeoutsRef = useRef(new Map());
  const knownNotificationIdsRef = useRef(new Set());
  const isBootstrappedRef = useRef(false);
  const previousActiveRoleRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const activeRole = useMemo(
    () => user?.activeRole || user?.mainRole || null,
    [user?.activeRole, user?.mainRole]
  );

  const scopedNotifications = useMemo(
    () => filterNotificationsForRole(notifications, activeRole),
    [notifications, activeRole]
  );

  const userRoleDisplay = useMemo(() => getRoleDisplayNameFromUser(user), [user]);

  const collegeInfo = useMemo(() => resolveCollegeInfo(user), [user]);
  const notificationSummary = useMemo(
    () => summarizeNotifications(scopedNotifications),
    [scopedNotifications]
  );
  const unreadNotifications = useMemo(
    () => scopedNotifications.filter((notification) => !notification.read),
    [scopedNotifications]
  );
  const notificationPreview = useMemo(
    () => unreadNotifications.slice(0, 4),
    [unreadNotifications]
  );
  const unreadBadgeCount = Math.max(0, Number(notificationSummary.unread) || 0);
  const unreadBadgeLabel = unreadBadgeCount > 99 ? "99+" : String(unreadBadgeCount);
  const currentUserName = useMemo(() => getUserDisplayName(user), [user]);
  const currentUserEmail = user?.email || "No email set";

  const loadNotifications = useCallback(async () => {
    const { data, error } = await safeRequest(() =>
      api.get("/notifications", { scope: "admin", limit: 20 })
    );
    if (data) {
      const list = toList(data);
      const nextNotifications = sortNotifications(list.length > 0 ? list : notificationSeed);
      setNotifications(nextNotifications);
      return nextNotifications;
    }

    if (!isBootstrappedRef.current && error) {
      const fallbackNotifications = sortNotifications(notificationSeed);
      setNotifications(fallbackNotifications);
      return fallbackNotifications;
    }

    return null;
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      const initialList = await loadNotifications();
      if (!isBootstrappedRef.current) {
        const baseline = Array.isArray(initialList)
          ? filterNotificationsForRole(initialList, activeRole)
          : [];
        knownNotificationIdsRef.current = new Set(baseline.map(getNotificationId));
        isBootstrappedRef.current = true;
      }
    };

    bootstrap();
    const handleRefresh = () => {
      loadNotifications();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadNotifications();
      }
    };

    window.addEventListener("focus", handleRefresh);
    window.addEventListener("online", handleRefresh);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const interval = window.setInterval(() => {
      loadNotifications();
    }, NOTIFICATION_POLL_MS);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener("online", handleRefresh);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loadNotifications, activeRole]);

  const toggleNotification = useCallback(() => {
    setNotifOpen((prev) => !prev);
    setDropdownOpen(false);
  }, []);

  const toggleProfile = useCallback(() => {
    setDropdownOpen((prev) => !prev);
    setNotifOpen(false);
  }, []);

  const handleMyAccountClick = useCallback(() => {
    setDropdownOpen(false);
    navigate("/my-account");
  }, [navigate]);

  const handleSettingsClick = useCallback(() => {
    setDropdownOpen(false);
    navigate("/settings");
  }, [navigate]);

  const handleNotificationsPageClick = useCallback(() => {
    setDropdownOpen(false);
    setNotifOpen(false);
    setActiveNotification(null);
    navigate("/notifications");
  }, [navigate]);

  const markNotificationAsRead = useCallback(async (notification) => {
    const id = notification?.id || notification?._id;
    if (!id || notification?.read) return;

    setNotifications((prev) =>
      prev.map((item) => {
        const itemId = item.id || item._id;
        return String(itemId) === String(id) ? { ...item, read: true } : item;
      })
    );

    await safeRequest(() => api.patch(`/notifications/${id}/read`));
  }, []);

  const handleNotificationPreviewClick = useCallback(
    (notification) => {
      setActiveNotification({ ...notification, read: true });
      setNotifOpen(false);
      setDropdownOpen(false);
      markNotificationAsRead(notification);
    },
    [markNotificationAsRead]
  );

  const handleCloseNotificationModal = useCallback(() => {
    setActiveNotification(null);
  }, []);

  const dismissLiveAlert = useCallback((alertId) => {
    setLiveAlerts((prev) => prev.filter((item) => item.alertId !== alertId));
    const timeout = alertTimeoutsRef.current.get(alertId);
    if (timeout) {
      window.clearTimeout(timeout);
      alertTimeoutsRef.current.delete(alertId);
    }
  }, []);

  useEffect(() => {
    if (!isBootstrappedRef.current) return;

    const currentIds = new Set(scopedNotifications.map(getNotificationId));
    const newUnreadNotifications = scopedNotifications.filter((notification) => {
      const id = getNotificationId(notification);
      return !knownNotificationIdsRef.current.has(id) && !notification.read;
    });

    if (newUnreadNotifications.length > 0) {
      playNotificationTone();
      const alerts = newUnreadNotifications.slice(0, 3).map((notification) => ({
        alertId: `adboard-alert-${getNotificationId(notification)}-${Date.now()}`,
        notification,
      }));

      setLiveAlerts((prev) => [...alerts, ...prev].slice(0, 4));
      showSystemNotification(newUnreadNotifications[0]);
    }

    knownNotificationIdsRef.current = currentIds;
  }, [scopedNotifications]);

  useEffect(() => {
    if (!isBootstrappedRef.current) return;
    if (previousActiveRoleRef.current === activeRole) return;
    previousActiveRoleRef.current = activeRole;
    knownNotificationIdsRef.current = new Set(scopedNotifications.map(getNotificationId));
    setLiveAlerts([]);
  }, [activeRole, scopedNotifications]);

  useEffect(() => {
    liveAlerts.forEach((alert) => {
      if (alertTimeoutsRef.current.has(alert.alertId)) return;
      const timeoutId = window.setTimeout(() => {
        dismissLiveAlert(alert.alertId);
      }, 7000);
      alertTimeoutsRef.current.set(alert.alertId, timeoutId);
    });
  }, [liveAlerts, dismissLiveAlert]);

  useEffect(() => () => {
    alertTimeoutsRef.current.forEach((timeoutId) => {
      window.clearTimeout(timeoutId);
    });
    alertTimeoutsRef.current.clear();
  }, []);

  const switchableRoles = useMemo(() => {
    if (!user) return [];
    const baseRoles = [];
    if (user.mainRole) baseRoles.push(user.mainRole);
    if (Array.isArray(user.roles)) baseRoles.push(...user.roles);
    if (user.activeRole) baseRoles.push(user.activeRole);
    // Teaching happens in Lekcha (the apps menu), so only office roles switch here.
    return [...new Set(baseRoles)].filter((role) => role && role !== "lecturer");
  }, [user]);

  const handleRoleSwitch = useCallback(
    (role) => {
      if (DISABLED_ROLE_SWITCHES.has(role)) return;
      if (role === user.activeRole) return;
      switchRole(role);
      const dest = roleDefaultRoutes[role] || `/${role}-dashboard`;
      navigate(dest, { replace: true });
      setDropdownOpen(false);
    },
    [user?.activeRole, switchRole, navigate]
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      const clickedOutsideDropdown =
        dropdownRef.current && !dropdownRef.current.contains(e.target);
      const clickedOutsideNotif =
        notifRef.current && !notifRef.current.contains(e.target);
      const clickedOutsideSidebarControl =
        sidebarControlRef.current &&
        !sidebarControlRef.current.contains(e.target) &&
        toggleButtonRef.current &&
        !toggleButtonRef.current.contains(e.target);

      if (clickedOutsideDropdown && clickedOutsideNotif) {
        setDropdownOpen(false);
        setNotifOpen(false);
      }
      if (clickedOutsideSidebarControl) {
        onCloseSidebarControl?.();
      }
    };

    document.addEventListener("click", handleClickOutside, true);
    return () => document.removeEventListener("click", handleClickOutside, true);
  }, [onCloseSidebarControl, toggleButtonRef]);

  useEffect(() => {
    if (!activeNotification || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        handleCloseNotificationModal();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [activeNotification, handleCloseNotificationModal]);

  return (
    <>
      <header className="app-header">
        <div className="app-header-left">
          <button
            className="app-header-menu-toggle"
            onClick={onToggleSidebar}
            ref={toggleButtonRef}
            aria-label={isMobile ? "Toggle sidebar" : "Sidebar control"}
            aria-haspopup={isMobile ? undefined : "menu"}
            aria-expanded={isMobile ? isSidebarOpen : sidebarControlOpen}
            data-sidebar-control-open={!isMobile && sidebarControlOpen ? "true" : "false"}
          >
            <PiSidebar />
          </button>
          {!isMobile && sidebarControlOpen ? (
            <div className="app-header-sidebar-control" ref={sidebarControlRef} role="menu" aria-label="Sidebar control">
              <div className="app-header-sidebar-control-title">Sidebar control</div>
              {[
                { id: "expanded", label: "Expanded" },
                { id: "collapsed", label: "Collapsed" },
                { id: "hover", label: "Expand on hover" },
              ].map((option) => {
                const active = sidebarMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`app-header-sidebar-control-option${active ? " is-active" : ""}`}
                    onClick={() => onSelectSidebarMode?.(option.id)}
                    role="menuitemradio"
                    aria-checked={active}
                  >
                    <span className="app-header-sidebar-control-marker">
                      {active ? <MdCheck /> : null}
                    </span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="app-header-brand">
            <h2>
              Adb<img className="a-logo-image" src="/adboard/adboard-logo-nobg.png" alt="Adboard logo" />ard
            </h2>
          </div>
        </div>

        <div className="app-header-middle">
          <div className="app-header-chip-group">
            <div className="app-header-chip">
              <FaUserAlt className="chip-icon" />
              <span className="chip-text">{userRoleDisplay}</span>
            </div>
            <div className="app-header-chip">
              <span className="chip-logo">
                <img
                  src={collegeInfo.logo}
                  alt="College logo"
                  loading="lazy"
                />
              </span>
              <span className="chip-text">{collegeInfo.shortName || collegeInfo.name}</span>
            </div>
          </div>
        </div>

        <div className="app-header-right">
          <AppSwitcher />
          <div className="header-notification" ref={notifRef}>
            <button
              className="app-header-icon-button"
              onClick={toggleNotification}
              aria-label="Toggle notifications"
              aria-expanded={notifOpen}
            >
              <FaBell className="header-icon" />
              {unreadBadgeCount > 0 ? (
                <span className="app-header-noti-count">{unreadBadgeLabel}</span>
              ) : null}
            </button>
            {notifOpen && (
              <div className="app-header-popover notification-panel">
                <div className="popover-head">
                  <p className="popover-title">Notifications</p>
                  <button
                    type="button"
                    className="popover-link-btn"
                    onClick={handleNotificationsPageClick}
                  >
                    View all
                  </button>
                </div>
                <ul className="notification-preview-list">
                  {notificationPreview.length === 0 ? (
                    <li className="notification-preview-empty">No unread notifications.</li>
                  ) : (
                    notificationPreview.map((note) => (
                      <li
                        key={note.id || note._id || note.reference || note.title}
                        className={`notification-preview-item ${note.read ? "read" : "unread"}`}
                      >
                        <button
                          type="button"
                          className="notification-preview-trigger"
                          onClick={() => handleNotificationPreviewClick(note)}
                        >
                          <div className="notification-preview-head">
                            <span className={`notification-priority-dot ${note.priority}`} />
                            <p className="notification-preview-title">{note.title}</p>
                          </div>
                          <p className="notification-preview-message">
                            {note.message || "No details available for this notification."}
                          </p>
                          <p className="notification-preview-meta">
                            {note.module || "General"} | {formatRelativeNotificationTime(note.createdAt)}
                          </p>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
                <div className="notification-popover-footer">
                  <button
                    type="button"
                    className="notification-go-btn"
                    onClick={handleNotificationsPageClick}
                  >
                    Go to Notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="admin-profile" ref={dropdownRef}>
            <button
              className="app-header-icon-button profile-trigger"
              onClick={toggleProfile}
              aria-label="Toggle profile menu"
              aria-expanded={dropdownOpen}
            >
              <FaUserCircle className="header-icon profile-icon" />
            </button>

            {dropdownOpen && (
              <div className="app-header-popover dropdown-menu">
                <div className="profile-summary">
                  <p className="profile-name">{currentUserName}</p>
                  <p className="profile-role">{currentUserEmail}</p>
                </div>

                <button className="dropdown-item" onClick={handleMyAccountClick}>
                  <FaUserAlt className="dropdown-icon" />
                  My Account
                </button>
                <button className="dropdown-item" onClick={handleNotificationsPageClick}>
                  <MdOutlineNotifications className="dropdown-icon" />
                  Notification Center
                </button>
                <button className="dropdown-item" onClick={handleSettingsClick}>
                  <MdOutlineSettings className="dropdown-icon" />
                  Account Settings
                </button>

                {switchableRoles.length > 1 && (
                  <>
                    <div className="menu-divider" />
                    <div className="dropdown-section-title">
                      <MdSwapHoriz /> Switch Role
                    </div>
                    {switchableRoles.map((role) => (
                      <button
                        key={role}
                        className={`dropdown-item role-item ${role === user.activeRole ? "active" : ""}`}
                        onClick={() => handleRoleSwitch(role)}
                        disabled={DISABLED_ROLE_SWITCHES.has(role)}
                        aria-disabled={DISABLED_ROLE_SWITCHES.has(role)}
                      >
                        {DISABLED_ROLE_SWITCHES.has(role)
                          ? `${rolesTitles[role] || role} (Coming soon)`
                          : (rolesTitles[role] || role)}
                        {role === user.activeRole && <MdCheck className="active-check" />}
                      </button>
                    ))}
                  </>
                )}

                <div className="menu-divider" />
                <Logout userName={currentUserName} onLoggedOut={() => setDropdownOpen(false)} />
              </div>
            )}
          </div>
        </div>
      </header>

      {activeNotification && typeof document !== "undefined" && createPortal(
        <div className="header-notification-modal-overlay" onClick={handleCloseNotificationModal}>
          <section
            className="header-notification-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="header-notification-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="header-notification-modal-top">
              <span className={`header-notification-priority ${activeNotification.priority || "normal"}`}>
                {(activeNotification.priority || "normal").toUpperCase()} PRIORITY
              </span>
              <button
                type="button"
                className="header-notification-modal-close"
                onClick={handleCloseNotificationModal}
                aria-label="Close notification details"
              >
                <MdClose />
              </button>
            </div>

            <h3 id="header-notification-modal-title" className="header-notification-modal-title">
              {activeNotification.title || "Notification"}
            </h3>
            <p className="header-notification-modal-message">
              {activeNotification.message || "No additional details available for this notification."}
            </p>

            <div className="header-notification-modal-meta">
              <div className="header-notification-meta-chip">
                <span>Module</span>
                <strong>{activeNotification.module || "General"}</strong>
              </div>
              <div className="header-notification-meta-chip">
                <span>Category</span>
                <strong>{activeNotification.category || "Update"}</strong>
              </div>
              <div className="header-notification-meta-chip">
                <span className="header-notification-time-label"><MdAccessTime /> Time</span>
                <strong>{formatNotificationDateTime(activeNotification.createdAt)}</strong>
              </div>
              <div className="header-notification-meta-chip">
                <span>Status</span>
                <strong>{activeNotification.read ? "Read" : "Unread"}</strong>
              </div>
            </div>

            <div className="header-notification-modal-actions">
              <button
                type="button"
                className="header-notification-action-btn secondary"
                onClick={handleCloseNotificationModal}
              >
                Close
              </button>
              <button
                type="button"
                className="header-notification-action-btn primary"
                onClick={handleNotificationsPageClick}
              >
                <MdOutlineNotifications />
                Open Notification Center
              </button>
            </div>
          </section>
        </div>,
        document.body
      )}

      {liveAlerts.length > 0 && (
        <div className="header-live-alerts" role="status" aria-live="polite">
          {liveAlerts.map((alert) => (
            <div
              key={alert.alertId}
              className="header-live-alert"
            >
              <button
                type="button"
                className="header-live-alert-main"
                onClick={() => {
                  dismissLiveAlert(alert.alertId);
                  handleNotificationPreviewClick(alert.notification);
                }}
              >
                <span className="header-live-alert-kicker">New Notification</span>
                <strong>{alert.notification.title || "Notification"}</strong>
                <span>
                  {alert.notification.message || "You have a new update."}
                </span>
              </button>
              <button
                type="button"
                className="header-live-alert-close"
                aria-label="Dismiss notification alert"
                onClick={() => dismissLiveAlert(alert.alertId)}
              >
                <MdClose />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default Header;
