// Layout.jsx
import Header from "./Header";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import "./Layout.css";
import { useState, useEffect, useRef } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/auth-context";
import { roleDefaultRoutes } from "../../lib/Utils";
import { api, safeRequest } from "../../lib/api";

const DESKTOP_SIDEBAR_MODE_KEY = "adboard:desktop-sidebar-mode";

const readDesktopSidebarMode = () => {
  if (typeof window === "undefined") return "hover";
  const value = window.localStorage.getItem(DESKTOP_SIDEBAR_MODE_KEY);
  return value === "expanded" || value === "collapsed" || value === "hover"
    ? value
    : "hover";
};

const Layout = () => {
  const { user } = useAuth();
  const navRoles = Array.from(
    new Set([...(user?.roles || []), user?.mainRole, user?.activeRole].filter(Boolean))
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [desktopSidebarMode, setDesktopSidebarMode] = useState(readDesktopSidebarMode);
  const [desktopHoverActive, setDesktopHoverActive] = useState(false);
  const [sidebarControlOpen, setSidebarControlOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const sidebarRef = useRef(null);
  const toggleButtonRef = useRef(null); // Add this ref for the toggle button
  const navigate = useNavigate();
  const location = useLocation();

  const toggleSidebar = () => {
    if (isMobile) {
      setSidebarOpen(prev => !prev);
      return;
    }
    setSidebarControlOpen(prev => !prev);
  };

  const openSidebarOnHover = () => {
    if (!isMobile && desktopSidebarMode === "hover") {
      setDesktopHoverActive(true);
    }
  };

  const closeSidebarOnHoverExit = () => {
    if (!isMobile && desktopSidebarMode === "hover") {
      setDesktopHoverActive(false);
    }
  };

  const effectiveSidebarOpen =
    isMobile
      ? sidebarOpen
      : desktopSidebarMode === "expanded" || (desktopSidebarMode === "hover" && desktopHoverActive);

  const handleDesktopSidebarModeChange = (mode) => {
    if (mode !== "expanded" && mode !== "collapsed" && mode !== "hover") return;
    setDesktopSidebarMode(mode);
    setDesktopHoverActive(false);
    setSidebarControlOpen(false);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DESKTOP_SIDEBAR_MODE_KEY, mode);
    }
  };

  // handle resize
  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      // On mobile, default sidebar to closed
      if (mobile) {
        setSidebarOpen(false);
        setSidebarControlOpen(false);
      } else {
        setDesktopHoverActive(false);
      }
    };
    
    onResize(); // Initial check
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // close on outside click (mobile)
  useEffect(() => {
    if (!sidebarOpen || !isMobile) return;
    
    const handleClickOutside = (e) => {
      // Don't close if clicking on toggle button
      if (toggleButtonRef.current && toggleButtonRef.current.contains(e.target)) {
        return;
      }
      
      // Don't close if clicking inside sidebar
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setSidebarOpen(false);
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [sidebarOpen, isMobile]);

  // if user logs in and we land on root, auto navigate to their default if available
  useEffect(() => {
    if (!user) return;
    // if currently at root ("/"), redirect to activeRole default
    if (window.location.pathname === import.meta.env.BASE_URL) {
      const resolvedRole = user?.activeRole || user?.mainRole || user?.userType;
      const dest = roleDefaultRoutes[resolvedRole] || "/";
      navigate(dest, { replace: true });
    }
  }, [user, navigate]);

  // for keyboard shortcuts like escape
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && sidebarOpen && isMobile) {
        setSidebarOpen(false);
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [sidebarOpen, isMobile]);

  useEffect(() => {
    if (isMobile) return undefined;

    const handleEsc = (e) => {
      if (e.key === "Escape") {
        setSidebarControlOpen(false);
      }
    };

    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isMobile]);

  useEffect(() => {
    if (!user) return;
    safeRequest(() =>
      api.post("/analytics/events", {
        module: "adboard",
        action: "page_view",
        entity: "route",
        entityId: location.pathname,
        status: user.activeRole || "admin"
      })
    );
  }, [location.pathname, user]);

  return (
    <div className="layout">
      <Header 
        onToggleSidebar={toggleSidebar}
        toggleButtonRef={toggleButtonRef} // Pass ref to Header
        isSidebarOpen={effectiveSidebarOpen}
        isMobile={isMobile}
        sidebarMode={desktopSidebarMode}
        sidebarControlOpen={sidebarControlOpen}
        onCloseSidebarControl={() => setSidebarControlOpen(false)}
        onSelectSidebarMode={handleDesktopSidebarModeChange}
      />

      <div className="layout-body">
        <Sidebar
          ref={sidebarRef} // Use forwardRef instead of wrapping div
          isOpen={effectiveSidebarOpen}
          roles={navRoles}
          isMobile={isMobile}
          activeRole={user?.activeRole}
          onMouseEnter={openSidebarOnHover}
          onMouseLeave={closeSidebarOnHoverExit}
          onClose={() => {
            setSidebarOpen(false);
          }}
        />

        <main className={`ad-main-content ${effectiveSidebarOpen ? "shifted" : ""}`}>
          <section className="content-shell">
            <Outlet />
          </section>
          <Footer />
        </main>
        
        {/* Mobile overlay when sidebar is open */}
        {isMobile && sidebarOpen && (
          <div 
            className="sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </div>
    </div>
  );
};

export default Layout;
