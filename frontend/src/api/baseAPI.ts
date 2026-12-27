import axios from "axios";

// Use Vite's same-origin proxy by default. Set VITE_API_URL only when a
// separate API origin is intentionally required (for example, a LAN test).
const baseURL = import.meta.env.VITE_API_URL?.trim() || "/api";
const baseAPI = axios.create({
  baseURL,
  withCredentials: true,
});

baseAPI.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

baseAPI.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export default baseAPI;
