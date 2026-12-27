// frontend/src/hooks/useLogin.ts
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../services/login.service";
import { useLoginStore, LoggedInUser } from "../store/loginStore";

export const useLogin = () => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const setUser = useLoginStore((state) => state.setUser);

  const handleLogin = async (values: { email: string; password: string }) => {
    setSubmitting(true);
    setError(null);

    try {
      const { user, token } = await loginUser(values.email, values.password);

      const loggedInUser: LoggedInUser = {
        id: user.id,
        email: user.email,
        role: user.role, // ✅ IMPORTANT
        firstTimeLogin: user.firstTimeLogin,
      };

      setUser(loggedInUser, token);

      if (loggedInUser.firstTimeLogin) {
        navigate("/change-password");
      } else {
        navigate("/dashboard");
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
