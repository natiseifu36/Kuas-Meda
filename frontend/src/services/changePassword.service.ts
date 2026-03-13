// frontend/src/service/changePassword.service.ts
import baseAPI from "../api/baseAPI";

interface ChangePasswordPayload {
  oldPassword?: string;
  newPassword: string;
}

export const changePasswordService = async (payload: ChangePasswordPayload) => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("User not logged in");

  const response = await baseAPI.post("/change-password", payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  return response.data;
};
