import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { FaBell, FaUserCircle, FaUserAlt, FaCog, FaChevronDown } from "react-icons/fa";
import { PiSidebar, PiBellRingingFill } from "react-icons/pi";
import { MdCheck, MdNotifications } from "react-icons/md";

import Logout from '../resources/Logout';
import AppSwitcher from './AppSwitcher';
import { useAuth } from '../../lib/AuthContext';
import { useData } from '../../lib/DataContext';
import { resolveCollegeBranding } from "../../lib/Utils";
import "./Header.css";

const getNotificationId = (notification) =>
  String(
    notification?.id ||
    notification?._id ||
    notification?.reference ||
    `${notification?.createdAt || "unknown-time"}-${notification?.title || "notification"}`
  );

const formatNotificationDateTime = (value) => {
  if (!value) return "Just now";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Just now";
  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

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
    // Ignore audio playback issues
  }
};

const showSystemNotification = (notification) => {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  const native = new Notification(notification.title || "New notification", {
    body: notification.message || notification.description || "You have a new update.",
    tag: `howfar-${getNotificationId(notification)}`,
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
  const { user } = useAuth();
  const {
    userNotifications,
    markNotificationAsRead,
    collegeInfo,
    isLoading: notificationsLoading
  } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeNotification, setActiveNotification] = useState(null);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const notifications = userNotifications || [];

  const unreadNotifications = useMemo(
    () => notifications.filter((notification) => !notification.read),
    [notifications]
  );
  const unreadCount = unreadNotifications.length;

  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const sidebarControlRef = useRef(null);
  const knownNotificationIdsRef = useRef(new Set());
  const alertTimeoutsRef = useRef(new Map());
  const hasNotificationBaselineRef = useRef(false);

  const identityRoleDisplay = "Student";

  const headerStudentIndex = useMemo(() => {
    const raw =
      user?.indexNo ||
      user?.indexNumber ||
      user?.studentId ||
      user?.index_no ||
      user?.admissionNumber ||
      user?.regNo ||
      user?.registrationNumber;
    const value = String(raw || "").trim();
    return value || "Not Assigned";
  }, [
    user?.indexNo,
    user?.indexNumber,
    user?.studentId,
    user?.index_no,
    user?.admissionNumber,
    user?.regNo,
    user?.registrationNumber
  ]);

  const headerAccountName = useMemo(() => {
    const first = String(user?.firstName || "").trim();
    const last = String(user?.lastName || "").trim();
    const full = `${first} ${last}`.trim();
    if (full) return full;
    if (user?.name) return String(user.name);
    if (user?.email) return String(user.email).split("@")[0];
    return "Account";
  }, [user?.firstName, user?.lastName, user?.name, user?.email]);

  const { collegeName, collegeLogo, collegeWebsite, collegeInitial } = resolveCollegeBranding({
    collegeInfo,
    user
  });

  // Close dropdowns when navigating
  useEffect(() => {
    setDropdownOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  // Optimized toggle handlers
  const toggleNotification = useCallback((e) => {
    e.stopPropagation();
    setNotifOpen(prev => !prev);
    setDropdownOpen(false);
  }, []);

  const toggleProfile = useCallback((e) => {
    e.stopPropagation();
    setDropdownOpen(prev => !prev);
    setNotifOpen(false);
  }, []);

  // Navigation handlers
  const handleMyAccountClick = useCallback(() => {
    setDropdownOpen(false);
    navigate('/my-account');
  }, [navigate]);

  const handleSettingsClick = useCallback(() => {
    setDropdownOpen(false);
    navigate('/settings');
  }, [navigate]);

  const handleMarkAllNotifications = useCallback(() => {
    notifications
      .filter((item) => !item.read)
      .forEach((item) => {
        const id = item.id || item._id;
        if (id) markNotificationAsRead?.(id);
      });
  }, [notifications, markNotificationAsRead]);

  const formatNotificationTime = useCallback((notification) => {
    const rawTime = notification?.time || notification?.createdAt || notification?.updatedAt;
    if (!rawTime) return "";
    const parsed = new Date(rawTime);
    if (Number.isNaN(parsed.getTime())) return String(rawTime);

    const diffMinutes = Math.floor((Date.now() - parsed.getTime()) / 60000);
    if (diffMinutes < 1) return "Just now";
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  }, []);

  const handleNotificationClick = useCallback(
    (notification) => {
      if (notification?.isAnnouncementReminder) {
        const actionUrl = String(notification?.actionUrl || "").trim();
        const match = actionUrl.match(/announcement[s]?-([^/?#]+)/i);
        const announcementId = match?.[1] || "";
        if (announcementId) {
          navigate(`/announcements#announcement-${announcementId}`, {
            state: { openAnnouncementId: String(announcementId) }
          });
        } else {
          navigate("/announcements");
        }
        setNotifOpen(false);
        return;
      }

      const id = notification?.id || notification?._id;
      if (id) {
        markNotificationAsRead?.(id);
      }

      setActiveNotification({ ...notification, read: true });
      setNotifOpen(false);
    },
    [markNotificationAsRead, navigate]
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
    if (notificationsLoading) return;

    const currentIds = new Set(notifications.map(getNotificationId));
    if (!hasNotificationBaselineRef.current) {
      knownNotificationIdsRef.current = currentIds;
      hasNotificationBaselineRef.current = true;
      return;
    }

    const newUnreadNotifications = notifications.filter((notification) => {
      const id = getNotificationId(notification);
      return !knownNotificationIdsRef.current.has(id) && !notification.read;
    });

    if (newUnreadNotifications.length > 0) {
      playNotificationTone();
      const alerts = newUnreadNotifications.slice(0, 3).map((notification) => ({
        alertId: `howfar-alert-${getNotificationId(notification)}-${Date.now()}`,
        notification
      }));
      setLiveAlerts((prev) => [...alerts, ...prev].slice(0, 4));
      showSystemNotification(newUnreadNotifications[0]);
    }

    knownNotificationIdsRef.current = currentIds;
  }, [notifications, notificationsLoading]);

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

  // Efficient click outside handler
  useEffect(() => {
    const handleClickOutside = (e) => {
      // Logout modal is rendered in a portal (outside dropdownRef).
      // Ignore its clicks so the profile dropdown doesn't unmount the Logout component mid-click.
      if (e.target?.closest?.(".logout-modal-overlay")) {
        return;
      }

      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (
        sidebarControlRef.current &&
        !sidebarControlRef.current.contains(e.target) &&
        toggleButtonRef.current &&
        !toggleButtonRef.current.contains(e.target)
      ) {
        onCloseSidebarControl?.();
      }
    };

    document.addEventListener('click', handleClickOutside, true);
    return () => document.removeEventListener('click', handleClickOutside, true);
  }, [onCloseSidebarControl, toggleButtonRef]);

  // Close on escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setNotifOpen(false);
        setActiveNotification(null);
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, []);

  useEffect(() => {
    if (!activeNotification || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [activeNotification]);

  return (
    <>
    <header className="header">
      <div className="header-left">
        <button 
          className="menu-toggle" 
          onClick={onToggleSidebar}
          ref={toggleButtonRef}
          aria-label={isMobile ? "Toggle sidebar" : "Sidebar control"}
          aria-haspopup={isMobile ? undefined : "menu"}
          aria-expanded={isMobile ? isSidebarOpen : sidebarControlOpen}
          data-sidebar-state={isSidebarOpen ? 'open' : 'closed'}
          data-sidebar-control-open={!isMobile && sidebarControlOpen ? 'true' : 'false'}
        >
          <PiSidebar />
        </button>
        {!isMobile && sidebarControlOpen ? (
          <div className="header-sidebar-control" ref={sidebarControlRef} role="menu" aria-label="Sidebar control">
            <div className="header-sidebar-control-title">Sidebar control</div>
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
                  className={`header-sidebar-control-option ${active ? 'active' : ''}`}
                  onClick={() => onSelectSidebarMode?.(option.id)}
                  role="menuitemradio"
                  aria-checked={active}
                >
                  <span className="header-sidebar-control-marker">
                    {active ? <MdCheck /> : null}
                  </span>
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="header-logo">
          <div className="logo-text">
            <span>H<img src="/howfar/howfar-logo-nobg.png" alt="o" className="logo-image" />wfar</span>
          </div>
        </div>
      </div>

      {/* Middle Section - Responsive College Info */}
      <div className="header-middle">
        <div className="user-info-card">
          <div className="user-role-badge">
            <FaUserAlt className="user-avatar" />
            <span className="user-role-text">{identityRoleDisplay}</span>
          </div>
          {collegeWebsite ? (
            <a
              className="college-info college-info-link"
              href={collegeWebsite}
              target="_blank"
              rel="noopener noreferrer"
              title={`Visit ${collegeName} website`}
            >
              <div className="college-logo-wrapper">
                {collegeLogo ? (
                  <img
                    src={collegeLogo}
                    alt={`${collegeName} logo`}
                    className="college-logo"
                    loading="lazy"
                  />
                ) : (
                  <span className="college-logo-fallback">{collegeInitial}</span>
                )}
              </div>
              <span className="college-name">{collegeName}</span>
            </a>
          ) : (
            <div className="college-info">
              <div className="college-logo-wrapper">
                {collegeLogo ? (
                  <img
                    src={collegeLogo}
                    alt={`${collegeName} logo`}
                    className="college-logo"
                    loading="lazy"
                  />
                ) : (
                  <span className="college-logo-fallback">{collegeInitial}</span>
                )}
              </div>
              <span className="college-name">{collegeName}</span>
            </div>
          )}
        </div>
      </div>

      <div className="header-right">
        {/* College website (mobile only — desktop uses the middle college card) */}
        {collegeWebsite && (
          <a
            className="college-link-mobile"
            href={collegeWebsite}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Visit ${collegeName} website`}
            title={`Visit ${collegeName} website`}
          >
            {collegeLogo ? (
              <img src={collegeLogo} alt={`${collegeName} logo`} loading="lazy" />
            ) : (
              <span className="college-link-mobile-fallback">{collegeInitial}</span>
            )}
          </a>
        )}

        <AppSwitcher />

        {/* Notifications */}
        <div className="notification-wrapper" ref={notifRef}>
          <button
            onClick={toggleNotification}
            aria-label="Toggle notifications"
            aria-expanded={notifOpen}
            className={`notification-button ${notifOpen ? 'active' : ''}`}
            data-count={unreadCount}
          >
            <MdNotifications className="notification-icon" />
            {unreadCount > 0 && (
              <span className="notification-badge">
                {unreadCount}
              </span>
            )}
          </button>
          
          {notifOpen && (
            <div className="notification-panel">
              <div className="notification-header">
                <h3 className="notification-title">
                  <PiBellRingingFill className="title-icon" />
                  Notifications
                </h3>
                {unreadCount > 0 && (
                  <button 
                    className="mark-all-read"
                    aria-label="Mark all as read"
                    onClick={handleMarkAllNotifications}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              
              <div className="notification-list">
                {unreadNotifications.length > 0 ? (
                  unreadNotifications.map((notification) => (
                    <div
                      key={notification.id || notification._id || notification.reference}
                      className="notification-item unread"
                      onClick={() => handleNotificationClick(notification)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          handleNotificationClick(notification);
                        }
                      }}
                    >
                      <div className="notification-icon-wrapper unread">
                        <span className="notification-emoji">{notification.icon || <FaBell />}</span>
                      </div>
                      <div className="notification-content">
                        <div className="notification-message-row">
                          <p className="notification-message-title">
                            {notification.title || notification.type || "Notification"}
                          </p>
                          <span className="notification-time">
                            {formatNotificationTime(notification)}
                          </span>
                        </div>
                        <p className="notification-message">
                          {notification.message || notification.description || notification.summary || "New update"}
                        </p>
                      </div>
                      <div className="unread-indicator" />
                    </div>
                  ))
                ) : (
                  <div className="no-notifications">
                    <MdNotifications className="empty-icon" />
                    <p>No unread notifications</p>
                  </div>
                )}
              </div>
              
              <div className="notification-footer">
                <button 
                  className="view-all-notifications"
                  onClick={() => navigate('/notifications')}
                >
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="profile-wrapper" ref={dropdownRef}>
          <button
            className="profile-trigger"
            onClick={toggleProfile}
            aria-label="Toggle profile menu"
            aria-expanded={dropdownOpen}
          >
            <div className="header-profile-avatar">
              <span className="profile-initial">
                {(user?.firstName || user?.email || 'U').charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="profile-info">
              <span className="profile-name profile-index">{headerStudentIndex}</span>
            </div>
            <div className={`dropdown-arrow ${dropdownOpen ? 'open' : ''}`}>
              <FaChevronDown />
            </div>
          </button>

          {dropdownOpen && (
            <div className="dropdown-menu">
              <div className="dropdown-header">
                <div className="dropdown-avatar">
                  <FaUserCircle className="dropdown-avatar-icon" />
                </div>
                <div className="dropdown-user-info">
                  <h4 className="dropdown-user-name">
                    {headerAccountName}
                  </h4>
                  <p className="dropdown-user-email">{headerStudentIndex}</p>
                </div>
              </div>
              
              <div className="dropdown-divider"></div>
              
              <button 
                className="dropdown-item"
                onClick={handleMyAccountClick}
              >
                <FaUserAlt className="dropdown-icon" />
                <span>My Account</span>
              </button>
              
              <button 
                className="dropdown-item"
                onClick={handleSettingsClick}
              >
                <FaCog className="dropdown-icon" />
                <span>Settings</span>
              </button>
              
              <div className="dropdown-divider"></div>
              
              <div className="dropdown-footer">
                <Logout />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>

    {liveAlerts.length > 0 && (
      <div className="header-live-alerts" role="status" aria-live="polite">
        {liveAlerts.map((alert) => (
          <div key={alert.alertId} className="header-live-alert">
            <button
              type="button"
              className="header-live-alert-main"
              onClick={() => {
                dismissLiveAlert(alert.alertId);
                handleNotificationClick(alert.notification);
              }}
            >
              <span className="header-live-alert-kicker">New Notification</span>
              <strong>{alert.notification.title || "Notification"}</strong>
              <span>
                {alert.notification.message || alert.notification.description || "You have a new update."}
              </span>
            </button>
            <button
              type="button"
              className="header-live-alert-close"
              aria-label="Dismiss notification alert"
              onClick={() => dismissLiveAlert(alert.alertId)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    )}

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
            <span className={`header-notification-priority ${(activeNotification.priority || "normal").toLowerCase()}`}>
              {(activeNotification.priority || "normal").toUpperCase()} PRIORITY
            </span>
            <button
              type="button"
              className="header-notification-modal-close"
              onClick={handleCloseNotificationModal}
              aria-label="Close notification details"
            >
              ×
            </button>
          </div>

          <h3 id="header-notification-modal-title" className="header-notification-modal-title">
            {activeNotification.title || "Notification"}
          </h3>
          <p className="header-notification-modal-message">
            {activeNotification.message || activeNotification.description || activeNotification.summary || "No additional details available for this notification."}
          </p>

          <div className="header-notification-modal-meta">
            <div className="header-notification-meta-chip">
              <span>Module</span>
              <strong>{activeNotification.module || "General"}</strong>
            </div>
            <div className="header-notification-meta-chip">
              <span>Category</span>
              <strong>{activeNotification.category || activeNotification.type || "Update"}</strong>
            </div>
            <div className="header-notification-meta-chip">
              <span>Time</span>
              <strong>{formatNotificationDateTime(activeNotification.time || activeNotification.createdAt || activeNotification.updatedAt)}</strong>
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
          </div>
        </section>
      </div>,
      document.body
    )}
    </>
  );
};

export default Header;


