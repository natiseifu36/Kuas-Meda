// frontend/src/services/registrationService.ts
import baseAPI from "../api/baseAPI";

export const registerUser = async (data: any) => {
  try {
    const response = await baseAPI.post("/register", data);
    return response.data;
  } catch (error: any) {
    const message = error?.response?.data?.message || "Failed to register";
    throw new Error(message);
  }
};
