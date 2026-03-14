// src/service/authService.ts
import baseAPI from "../api/baseAPI";

export const changePasswordService = async (
  oldPassword: string,
  newPassword: string,
) => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("User not logged in");

  const res = await baseAPI.post(
    "/auth/change-password",
    { oldPassword, newPassword },
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );

  if (res.status !== 200)
    throw new Error(res.data.message || "Failed to change password");

  return res.data;
};
