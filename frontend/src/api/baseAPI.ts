// src/api/baseAPI.ts

import axios from "axios";

// In dev: hit backend directly (avoids proxy issues). In prod: use relative /api.
const baseURL =
  import.meta.env.DEV ? "http://localhost:5000/api" : "/api";

const baseAPI = axios.create({
  baseURL,
  withCredentials: true,
});

baseAPI.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

baseAPI.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }

    return Promise.reject(error);
  },
);

export default baseAPI;
