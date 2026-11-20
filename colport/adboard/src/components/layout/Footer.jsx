import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { PiGridFour, PiShieldCheck } from "react-icons/pi";
import { useAuth } from "../../lib/auth-context";
import { getRoleDisplayNameFromUser, resolveCollegeInfo } from "../../lib/Utils";
import "./Footer.css";

const formatRouteTitle = (pathname) => {
  if (!pathname || pathname === "/") return "Dashboard";
  const segment = pathname.replace(/^\//, "").split("/")[0] || "dashboard";
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export default function Footer() {
  const { user } = useAuth();
  const location = useLocation();
  const collegeInfo = useMemo(() => resolveCollegeInfo(user), [user]);
  const roleDisplay = useMemo(() => getRoleDisplayNameFromUser(user), [user]);
  const pageName = useMemo(() => formatRouteTitle(location.pathname), [location.pathname]);
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer" role="contentinfo">
      <div className="app-footer-left">
        <span className="app-footer-brand">{roleDisplay}</span>
        <span className="app-footer-org">{collegeInfo.shortName || collegeInfo.name}</span>
      </div>

      <div className="app-footer-center">
        <span className="app-footer-pill app-footer-module-pill">
          <PiGridFour aria-hidden="true" />
          <span>Module:</span>
          <strong>{pageName}</strong>
        </span>
        <span className="app-footer-pill app-footer-status-pill">
          <PiShieldCheck aria-hidden="true" />
          <span>Secure Session</span>
        </span>
      </div>

      <div className="app-footer-right">
        <span className="app-footer-meta">Adboard</span>
        <span className="app-footer-meta">v1.0.0</span>
        <span className="app-footer-legal">&copy; {year} Colport Systems Ltd.</span>
      </div>
    </footer>
  );
}
