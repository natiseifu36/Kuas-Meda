// frontend/src/components/routes/ProtectedRoute.tsx
import React, { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";
import { isTokenValid } from "../../utils/auth";

const ProtectedRoute: React.FC = () => {
  const { user, token, logout } = useLoginStore();

  useEffect(() => {
    if (token && !isTokenValid(token)) {
      logout();
    }
  }, [token, logout]);

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  if (!isTokenValid(token)) {
    return <Navigate to="/login" replace />;
  }

  if (user.firstTimeLogin) {
    return <Navigate to="/change-password" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
