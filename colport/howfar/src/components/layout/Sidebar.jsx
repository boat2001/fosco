import { forwardRef, useMemo } from "react";
import { useAuth } from '../../lib/AuthContext';
import { useData } from '../../lib/DataContext';
import { FaUserAlt } from "react-icons/fa";
import { 
  MdDashboard, 
  MdAttachMoney, 
  MdSchool, 
  MdCampaign, 
  MdChat, 
  MdSettings,
  MdAnalytics,
  MdPeople,
  MdAssignment,
  MdEvent,
  MdAnnouncement,
  MdFeedback,
  MdAdminPanelSettings,
  MdSupervisorAccount,
  MdReportProblem
} from "react-icons/md";
import { NavLink } from "react-router-dom";
import { resolveCollegeBranding } from "../../lib/Utils";
import "./Sidebar.css";

// General items for ALL students
export const generalItems = [
  { name: "Dashboard", path: "student-dashboard", icon: <MdDashboard /> },
  { name: "My Fees", path: "fees", icon: <MdAttachMoney /> },
  { name: "Academics", path: "academics", icon: <MdSchool /> },
  { name: "Announcements", path: "announcements", icon: <MdCampaign /> },
  { name: "Members Chat", path: "members-chat", icon: <MdChat /> },
  { name: "Report Issue", path: "report-issue", icon: <MdReportProblem /> },
  { name: "Settings", path: "settings", icon: <MdSettings /> },
];

// Leadership-specific items (only visible to leaders)
export const leadershipItems = {
  // For Course Representatives
  course_rep: [
    { name: "Course Announcements", path: "course-announcements", icon: <MdAnnouncement /> },
    { name: "Course Reports", path: "course-reports", icon: <MdAnalytics /> },
    { name: "Manage Course Events", path: "course-events", icon: <MdEvent /> },
    { name: "Student Feedback", path: "course-feedback", icon: <MdFeedback /> },
  ],
  
  // For Hall Executives
  hall_exec: [
    { name: "Hall Announcements", path: "hall-announcements", icon: <MdAnnouncement /> },
    { name: "Hall Management", path: "hall-management", icon: <MdPeople /> },
    { name: "Hall Events", path: "hall-events", icon: <MdEvent /> },
    { name: "Hall Reports", path: "hall-reports", icon: <MdAnalytics /> },
  ],
  
  // For Department Executives
  dept_exec: [
    { name: "Dept Announcements", path: "dept-announcements", icon: <MdAnnouncement /> },
    { name: "Dept Reports", path: "dept-reports", icon: <MdAnalytics /> },
    { name: "Manage Dept Events", path: "dept-events", icon: <MdEvent /> },
    { name: "Faculty Liaison", path: "faculty-liaison", icon: <MdAssignment /> },
  ],
  
  // For SRC Representatives (Highest privileges)
  src_rep: [
    { name: "Global Announcements", path: "global-announcements", icon: <MdAnnouncement /> },
    { name: "SRC Dashboard", path: "src-dashboard", icon: <MdDashboard /> },
    { name: "All Reports", path: "all-reports", icon: <MdAnalytics /> },
    { name: "Event Management", path: "event-management", icon: <MdEvent /> },
    { name: "Student Feedback", path: "student-feedback", icon: <MdFeedback /> },
    { name: "Leader Portal", path: "leader-portal", icon: <MdSupervisorAccount /> },
  ],
  
  // For Denomination Leaders
  denom_leader: [
    { name: "Group Announcements", path: "group-announcements", icon: <MdAnnouncement /> },
    { name: "Group Events", path: "group-events", icon: <MdEvent /> },
    { name: "Members Management", path: "members-management", icon: <MdPeople /> },
  ],
  
  // For Administrators
  admin: [
    { name: "Admin Dashboard", path: "admin-dashboard", icon: <MdDashboard /> },
    { name: "User Management", path: "user-management", icon: <MdPeople /> },
    { name: "Role Management", path: "role-management", icon: <MdAdminPanelSettings /> },
    { name: "System Analytics", path: "system-analytics", icon: <MdAnalytics /> },
  ]
};

const Sidebar = forwardRef(({ isOpen, isMobile, onClose, onMouseEnter, onMouseLeave }, ref) => {
  const { user } = useAuth();
  const { collegeInfo } = useData();
  const sidebarVersion =
    import.meta.env.VITE_HOWFAR_VERSION ||
    import.meta.env.VITE_APP_VERSION ||
    "v1.0.0";
  
  // Get leadership items based on user's active role
  const leadershipItemsToShow = useMemo(() => {
    if (!user?.activeRole) return [];
    
    // Check if user is any type of leader
    const isLeader = user.leadershipRoles?.length > 0 || 
                     user.activeRole !== 'student';
    
    if (!isLeader) return [];
    
    // Return items specific to user's active role
    return leadershipItems[user.activeRole] || [];
  }, [user]);
  
  // Combine general items with leadership items
  const itemsToRender = useMemo(() => {
    return [...leadershipItemsToShow, ...generalItems];
  }, [leadershipItemsToShow]);

  const uniqueItems = Array.from(
    new Map(itemsToRender.map((item) => [item.path, item])).values()
  );

  const identityRoleDisplay = "Student";

  const { collegeName, collegeLogo, collegeInitial } = resolveCollegeBranding({
    collegeInfo,
    user
  });

  // Check if user is a leader to show leader badge
  const isUserLeader = useMemo(() => {
    return leadershipItemsToShow.length > 0;
  }, [leadershipItemsToShow]);

  return (
    <aside
      ref={ref}
      className={`sidebar ${isOpen ? "open" : "collapsed"} ${isMobile ? "mobile" : ""}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {/* Leader Badge */}
      {isUserLeader && (
        <div className="leader-badge">
          <MdSupervisorAccount className="badge-icon" />
          {isOpen && <span className="badge-text">Leadership Mode</span>}
        </div>
      )}
      
      <nav className="sidebar-menu">
        {uniqueItems.map((item, idx) => (
          <NavLink
            key={idx}
            to={item.path}
            end
            className={({ isActive }) => `menu-item ${isActive ? "active" : ""} ${leadershipItemsToShow.includes(item) ? 'leader-item' : ''}`}
            onClick={() => {
              if (isMobile) {
                onClose();
              }
            }}
            title={!isOpen ? item.name : ""} // Tooltip for collapsed state
          >
            <span className="menu-icon">{item.icon}</span>
            {isOpen && <span className="menu-label">{item.name}</span>}
          </NavLink>
        ))}
      </nav>

      {/* MVP lock: keep chat nav item visible, but hide sidebar recent-chat widgets until full chat launch.
      <div className={`sidebar-recent-chats ${isMobile ? "mobile" : isOpen ? "expanded" : "collapsed"}`}>
          {isMobile || isOpen ? (
            <>
              <div className="recent-chats-head">
                <span>Recent Chats</span>
                <div className="recent-chats-head-actions">
                  {recentUnreadTotal > 0 ? (
                    <span className="recent-chats-unread">{recentUnreadTotal} new</span>
                  ) : null}
                  <NavLink to="members-chat" className="recent-chats-link">Open</NavLink>
                </div>
              </div>
              <div className="recent-chats-list">
                {recentChatsLoading ? (
                  <div className="recent-chat-empty">Loading...</div>
                ) : recentChats.length ? (
                  recentChats.map((chat) => (
                    <NavLink
                      key={chat.id}
                      to={`members-chat/chat/${chat.id}`}
                      className="recent-chat-item"
                      onClick={() => {
                        if (isMobile) onClose();
                      }}
                    >
                      <div className="recent-chat-avatar-wrap">
                        <span className="recent-chat-avatar">{chatInitials(chat.name)}</span>
                      </div>
                      <div className="recent-chat-content">
                        <div className="recent-chat-top">
                          <span className="recent-chat-name" title={chat.name}>{chat.name}</span>
                          <span className="recent-chat-top-meta">
                            <span className="recent-chat-time">{formatRecentTime(chat.lastMessageTime)}</span>
                            {chat.unreadCount > 0 ? (
                              <span className="recent-chat-badge">{chat.unreadCount}</span>
                            ) : null}
                          </span>
                        </div>
                        <div className="recent-chat-bottom">
                          <span className="recent-chat-message" title={chat.lastMessage}>{chat.lastMessage}</span>
                        </div>
                      </div>
                    </NavLink>
                  ))
                ) : (
                  <div className="recent-chat-empty">No recent chats</div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="recent-chat-icons-head">Recent chats</div>
              <div className="recent-chat-icons">
                {recentChatsLoading ? (
                  <span className="recent-chat-icon-empty">...</span>
                ) : recentChats.length ? (
                  recentChats.map((chat) => (
                    <NavLink
                      key={chat.id}
                      to={`members-chat/chat/${chat.id}`}
                      className="recent-chat-icon"
                      title={chat.name}
                    >
                      <span className="recent-chat-icon-text">{chatInitials(chat.name)}</span>
                      {chat.unreadCount > 0 ? (
                        <span className="recent-chat-icon-badge">{chat.unreadCount}</span>
                      ) : null}
                    </NavLink>
                  ))
                ) : (
                <span className="recent-chat-icon-empty">-</span>
                )}
              </div>
            </>
          )}
        </div>
      */}
      
      {isMobile && (
        <div className="sidebar-identity">
          <div className="identity-item user-role">
            <span className="identity-icon-wrap">
              <FaUserAlt className="avatar" />
            </span>
            <div className="identity-copy">
              <span className="role" title={identityRoleDisplay}>{identityRoleDisplay}</span>
            </div>
          </div>
          <div className="identity-item college">
            <span className="identity-icon-wrap logo">
              {collegeLogo ? (
                <img src={collegeLogo} alt="logo" loading="lazy" />
              ) : (
                <span className="college-logo-fallback">{collegeInitial}</span>
              )}
            </span>
            <div className="identity-copy">
              <span className="name" title={collegeName}>{collegeName}</span>
            </div>
          </div>
        </div>
      )}

      <div className="app-version">
        <span>{`Howfar ${sidebarVersion}`}</span>
      </div>

    </aside>
  );
});

export default Sidebar;
