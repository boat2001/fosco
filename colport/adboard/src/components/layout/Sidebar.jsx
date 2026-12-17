import { forwardRef, useEffect, useMemo, useState } from "react";
import { MdCampaign, MdFeedback, MdChat, MdSettings, MdDashboard, MdNetworkCheck, MdWorkspacesFilled, MdManageAccounts, MdInsights, MdMenuBook, MdHowToReg, MdPeople, MdPayments, MdFactCheck, MdCalculate, MdReceiptLong, MdPerson, MdGroup, MdInventory, MdTag, MdMailOutline, MdMap, MdAssignment, MdFindInPage, MdVolunteerActivism, MdInbox, MdHomeRepairService, MdShoppingCart, MdWarehouse, MdConstruction, MdLocalShipping, MdDirectionsCar, MdLayers, MdBed, MdCalendarMonth, MdHandshake, MdGavel, MdLightbulbOutline, MdEvent, MdReportProblem, MdHistory, MdStorefront, MdGroups, MdEventRepeat, MdBadge, MdRateReview, MdSwapVert } from "react-icons/md";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../lib/auth-context";
import { api, safeRequest } from "../../lib/api";
import { getRoleDisplayNameFromUser, resolveCollegeInfo } from "../../lib/Utils";
import "./Sidebar.css";

// General items
const generalItems = [
  { name: "Announcements", path: "announcements", icon: <MdCampaign /> },
  { name: "Reported Issues", path: "reported-issues", icon: <MdFeedback /> },
  { name: "Office Chat", path: "office-chat", icon: <MdChat /> },
  { name: "Settings", path: "settings", icon: <MdSettings /> },
];

// Role-specific items
const roleItems = {
  it_office: [
    { name: "Dashboard", path: "it-dashboard", icon: <MdDashboard /> },
    { name: "Systems", path: "systems", icon: <MdNetworkCheck /> },
    { name: "Projects", path: "projects", icon: <MdWorkspacesFilled /> },
  ],

  principal: [
    { name: "Dashboard", path: "principal-dashboard", icon: <MdDashboard /> },
    { name: "Management", path: "management", icon: <MdManageAccounts /> },
    { name: "Finance", path: "finance", icon: <MdInsights /> },
    { name: "Academics", path: "academics", icon: <MdMenuBook /> },
  ],

  vice_principal: [
    { name: "Dashboard", path: "vice-dashboard", icon: <MdDashboard /> },
    { name: "Admissions", path: "admissions", icon: <MdHowToReg /> },
    { name: "Academics", path: "academics", icon: <MdMenuBook /> },
    { name: "Committees", path: "committees", icon: <MdPeople /> },
  ],

  accounts_office: [
    { name: "Dashboard", path: "accounts-dashboard", icon: <MdDashboard />},
    { name: "Payments", path: "payments", icon: <MdPayments /> },
    { name: "Reconciliation", path: "reconciliation", icon: <MdFactCheck /> },
  ],

  finance_office: [
    { name: "Dashboard", path: "finance-dashboard", icon: <MdDashboard /> },
    { name: "Billing", path: "billing", icon: <MdReceiptLong /> },
    { name: "Approvals", path: "approvals", icon: <MdCalculate /> },
  ],

  accountant: [
    { name: "Dashboard", path: "accountant-dashboard", icon: <MdDashboard /> },
    { name: "Accounting", path: "accounting", icon: <MdCalculate /> },
    { name: "Reports", path: "reports", icon: <MdReceiptLong /> },
  ],

  registry: [
    { name: "Dashboard", path: "registry-dashboard", icon: <MdDashboard /> },
    { name: "Students", path: "students", icon: <MdGroup /> },
    { name: "Staff", path: "staff", icon: <MdPerson /> },
  ],

  academic: [
    { name: "Dashboard", path: "academic-dashboard", icon: <MdDashboard /> },
    { name: "Timetable", path: "timetable", icon: <MdCalendarMonth /> },
    { name: "Examinations", path: "exams", icon: <MdEvent /> },
  ],

  librarian: [
    { name: "Dashboard", path: "library-dashboard", icon: <MdDashboard /> },
    { name: "Catalogue", path: "catalogue", icon: <MdTag /> },
    { name: "Loans", path: "loans", icon: <MdMenuBook /> },
  ],

  secretary: [
    { name: "Dashboard", path: "secretary-dashboard", icon: <MdDashboard /> },
    { name: "Correspondence", path: "correspondence", icon: <MdMailOutline /> },
    { name: "Meetings", path: "meetings", icon: <MdGroups /> },
  ],

  sts: [
    { name: "Dashboard", path: "sts-dashboard", icon: <MdDashboard /> },
    { name: "Placements", path: "placement", icon: <MdMap /> },
    { name: "Scoring", path: "scoring", icon: <MdAssignment /> },
  ],

  auditor: [
    { name: "Dashboard", path: "auditor-dashboard", icon: <MdDashboard /> },
    { name: "Findings", path: "audit-findings", icon: <MdRateReview /> },
    { name: "Records under review", path: "auditing", icon: <MdFindInPage /> },
    { name: "Audit trail", path: "audit-trail", icon: <MdHistory /> },
  ],

  student_affairs: [
    { name: "Dashboard", path: "student-affairs-dashboard", icon: <MdDashboard /> },
    { name: "Cases", path: "affairs", icon: <MdVolunteerActivism /> },
    { name: "Submissions", path: "submissions", icon: <MdInbox /> },
  ],

  quality_assurance: [
    { name: "Dashboard", path: "quality-assurance-dashboard", icon: <MdDashboard /> },
    { name: "Reviews", path: "quality-reviews", icon: <MdAssignment /> },
  ],

  procurement: [
    { name: "Dashboard", path: "procurement-dashboard", icon: <MdDashboard /> },
    { name: "Requisitions", path: "requisitions", icon: <MdShoppingCart /> },
    { name: "Suppliers", path: "suppliers", icon: <MdStorefront /> },
  ],

  maintenance: [
    { name: "Dashboard", path: "maintenance-dashboard", icon: <MdDashboard /> },
    { name: "Work orders", path: "work-orders", icon: <MdHomeRepairService /> },
    { name: "Planned work", path: "planned-maintenance", icon: <MdEventRepeat /> },
  ],

  estate: [
    { name: "Dashboard", path: "estate-dashboard", icon: <MdDashboard /> },
    { name: "Properties", path: "properties", icon: <MdWarehouse /> },
    { name: "Projects", path: "estate-projects", icon: <MdConstruction /> },
  ],

  stores: [
    { name: "Dashboard", path: "stores-dashboard", icon: <MdDashboard /> },
    { name: "Stock", path: "stock", icon: <MdInventory /> },
    { name: "Receipts and issues", path: "supply", icon: <MdSwapVert /> },
  ],

  transport: [
    { name: "Dashboard", path: "transport-dashboard", icon: <MdDashboard /> },
    { name: "Fleet", path: "vehicles", icon: <MdDirectionsCar /> },
    { name: "Trips", path: "trips", icon: <MdLocalShipping /> },
  ],

  counsellor: [
    { name: "Dashboard", path: "counsellor-dashboard", icon: <MdDashboard /> },
    { name: "Sessions", path: "counselling", icon: <MdChat /> },
    { name: "Guidance", path: "guidance", icon: <MdLightbulbOutline /> },
  ],

  hod: [
    { name: "Dashboard", path: "hod-dashboard", icon: <MdDashboard /> },
    { name: "Course allocations", path: "department", icon: <MdLayers /> },
    { name: "Teaching staff", path: "department-staff", icon: <MdBadge /> },
  ],

  hall_master: [
    { name: "Dashboard", path: "hall-dashboard", icon: <MdDashboard /> },
    { name: "Rooms", path: "hall", icon: <MdBed /> },
    { name: "Incidents", path: "hall-incidents", icon: <MdReportProblem /> },
  ],

  // Lectures: what a lecturer teaches, alongside any office they hold.
  lecturer: [
    { name: "Lectures", path: "lecturer-dashboard", icon: <MdDashboard /> },
    { name: "My timetable", path: "my-lectures", icon: <MdEvent /> },
    { name: "My courses", path: "my-courses", icon: <MdMenuBook /> },
  ],

  src: [
    { name: "Dashboard", path: "src-dashboard", icon: <MdDashboard /> },
    { name: "Activities", path: "operations", icon: <MdHandshake /> },
    { name: "Issues desk", path: "desk", icon: <MdGavel /> },
  ],
};

const Sidebar = forwardRef(({ isOpen, roles = [], isMobile, onClose, onMouseEnter, onMouseLeave }, ref) => {
  const { user } = useAuth();
  const [pendingPaymentsCount, setPendingPaymentsCount] = useState(0);
  const userRoleDisplay = useMemo(() => getRoleDisplayNameFromUser(user), [user]);
  const collegeInfo = useMemo(() => resolveCollegeInfo(user), [user]);

  const moduleItems = Array.from(
    new Map(
      roles
        .flatMap((role) => roleItems[role] || [])
        .map((item) => [item.path, item])
    ).values()
  );

  const sharedItems = Array.from(
    new Map(generalItems.map((item) => [item.path, item])).values()
  );

  const hasPaymentsNav = moduleItems.some((item) => item.path === "payments");

  useEffect(() => {
    if (!hasPaymentsNav) {
      setPendingPaymentsCount(0);
      return undefined;
    }

    let cancelled = false;
    const loadPending = async () => {
      const { data } = await safeRequest(() => api.get("/admin/payments/summary"));
      if (!data || cancelled) return;
      setPendingPaymentsCount(Number(data.pendingUnderReviewCount || 0));
    };

    loadPending();
    const intervalId = setInterval(loadPending, 20000);
    const onFocus = () => loadPending();
    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
    };
  }, [hasPaymentsNav]);

  const renderNavItems = (items) =>
    items.map((item) => {
      const badgeCount = item.path === "payments" ? pendingPaymentsCount : 0;
      const badgeLabel = badgeCount > 99 ? "99+" : String(badgeCount);

      return (
        <NavLink
          key={item.path}
          to={item.path}
          end
          title={!isOpen ? item.name : ""}
          className={({ isActive }) => `menu-item ${isActive ? "active" : ""}`}
          onClick={() => {
            if (isMobile) onClose();
          }}
        >
          <span className="menu-icon-wrap">
            <span className="menu-icon">{item.icon}</span>
            {!isOpen && badgeCount > 0 && <span className="menu-badge">{badgeLabel}</span>}
          </span>
          {isOpen && (
            <span className="menu-label-wrap">
              <span className="menu-label">{item.name}</span>
              {badgeCount > 0 && <span className="menu-badge inline">{badgeLabel}</span>}
            </span>
          )}
        </NavLink>
      );
    });

  return (
    <aside
      ref={ref}
      className={`sidebar ${isOpen ? "open" : "collapsed"} ${isMobile ? "mobile" : ""}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="sidebar-shell">
        <nav className="sidebar-menu">
          <div className="sidebar-section">
            {renderNavItems(moduleItems)}
          </div>

          <div className="sidebar-section">
            {renderNavItems(sharedItems)}
          </div>
        </nav>

        {isMobile && (
          <div className="sidebar-identity">
            {isOpen ? (
              <>
                <div className="sidebar-identity-chip">
                  <span className="sidebar-identity-icon">
                    <MdPerson />
                  </span>
                  <span className="sidebar-identity-text">{userRoleDisplay}</span>
                </div>
                <div className="sidebar-identity-chip">
                  <span className="sidebar-identity-logo">
                    <img
                      src={collegeInfo.logo}
                      alt="College logo"
                      loading="lazy"
                    />
                  </span>
                  <span className="sidebar-identity-text">{collegeInfo.shortName || collegeInfo.name}</span>
                </div>
              </>
            ) : (
              <span className="sidebar-identity-mini" title={collegeInfo.shortName || collegeInfo.name}>
                <img
                  src={collegeInfo.logo}
                  alt="College logo"
                  loading="lazy"
                />
              </span>
            )}
          </div>
        )}

        <div className="app-version">
          {isOpen ? (
            <span>Adboard v1.0.0</span>
          ) : (
            <span>v1.0</span>
          )}
        </div>
      </div>

    </aside>
  );
});

export default Sidebar;
