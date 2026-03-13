// src/service/authService.ts
import axios from "axios";
import { API_BASE_URL } from "../config/baseAPI";

export const changePasswordService = async (
  oldPassword: string,
  newPassword: string,
) => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("User not logged in");

  const res = await axios.post(
    `${API_BASE_URL}/auth/change-password`,
    { oldPassword, newPassword },
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );

  if (res.status !== 200)
    throw new Error(res.data.message || "Failed to change password");

  return res.data;
};
