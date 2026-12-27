// frontend/src/service/login.service.ts
import baseAPI from "../api/baseAPI";

interface LoginResponse {
  success: boolean;
  user: any;
  token: string;
}

export const loginUser = async (
  email: string,
  password: string,
): Promise<LoginResponse> => {
  const response = await baseAPI.post("/auth/login", {
    email,
    password,
  });

  return response.data;
};
