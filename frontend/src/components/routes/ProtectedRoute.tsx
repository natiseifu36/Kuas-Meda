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
    return <Navigate to="/login" replace />;
  }

  if (user.firstTimeLogin) {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role as "Admin" | "Owner" | "Agent")) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
