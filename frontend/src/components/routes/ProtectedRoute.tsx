// frontend/src/components/routes/ProtectedRoute.tsx
import React, { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";
import { isTokenValid } from "../../utils/auth";

interface ProtectedRouteProps {
  allowedRoles?: Array<"Admin" | "Owner" | "Agent">;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { user, token, logout } = useLoginStore();

  useEffect(() => {
    if (token && !isTokenValid(token)) logout();
  }, [token, logout]);

  if (!user || !token || !isTokenValid(token)) {
    return <Navigate to={`/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`} replace />;
  }

  if (user.firstTimeLogin) {
    return <Navigate to={`/change-password?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`} replace />;
  }

  if (user.role === "Owner" && window.location.pathname.startsWith("/dashboard") && user.defaultFieldSlug) {
    const target = "/" + user.defaultFieldSlug + window.location.pathname;
    return <Navigate to={target} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role as "Admin" | "Owner" | "Agent")) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
