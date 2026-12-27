// frontend/src/hooks/useAuth.ts
import { useNavigate } from "react-router-dom";

export const useAuth = () => {
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("token"); // remove JWT or session info
    navigate("/login");
  };

  return { logout };
};
