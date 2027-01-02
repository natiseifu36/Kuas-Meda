// frontend/src/hooks/useLogin.ts
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { loginUser } from "../services/login.service";
import { useLoginStore, LoggedInUser } from "../store/loginStore";

export const useLogin = () => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = new URLSearchParams(location.search).get("returnTo");
  const safeReturnTo = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : null;

  const setUser = useLoginStore((state) => state.setUser);

  const handleLogin = async (values: { email: string; password: string }) => {
    setSubmitting(true);
    setError(null);

    try {
      const { user, token } = await loginUser(values.email, values.password);

      const loggedInUser: LoggedInUser = {
        id: user.id,
        email: user.email,
        name: user.full_name,
        role: user.role,
        firstTimeLogin: user.firstTimeLogin,
        defaultFieldSlug: user.defaultFieldSlug ?? null,
      };

      setUser(loggedInUser, token);

      const roleHome = loggedInUser.role === "Employee"
        ? "/employee/check-in"
        : loggedInUser.role === "Owner" && loggedInUser.defaultFieldSlug
          ? `/${loggedInUser.defaultFieldSlug}/dashboard`
          : "/dashboard";
      const destination = safeReturnTo || roleHome;
      const ownerDestination = /^\/[a-z0-9-]+\/dashboard(?:\/|$)/i.test(destination);
      const roleSafeDestination = loggedInUser.role === "Employee"
        ? (destination === "/employee/check-in" ? destination : roleHome)
        : loggedInUser.role === "Owner"
          ? (ownerDestination ? destination : roleHome)
          : (destination.startsWith("/dashboard") ? destination : roleHome);

      if (loggedInUser.firstTimeLogin) {
        navigate(`/change-password?returnTo=${encodeURIComponent(roleSafeDestination)}`);
      } else {
        navigate(roleSafeDestination);
      }
    } catch (err: any) {
      console.error("Login error:", err);

      setError(
        err.response?.data?.message ||
          "Login failed. Please check your credentials.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return { handleLogin, submitting, error };
};
