import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function ProtectedRoute({ requiredRoles = [] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;

  if (requiredRoles.length === 0) return <Outlet />; // any logged user
  
  // check if user's roles overlap
  const has = user.roles?.some((r) => requiredRoles.includes(r));
  if (!has) return <div style={{ padding: 40 }}>Unauthorized — you don’t have access.</div>;
  return <Outlet />;
}
