import { Request, Response } from "express";
import { loginUser } from "../services/login.service";

export async function loginController(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    const { user, token } = await loginUser({ email, password });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user,
      token,
    });
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : "Login failed. Please try again.";

    console.error("Login error:", errorMessage);

    const statusCode =
      errorMessage === "Email and password are required." ||
      errorMessage === "Invalid email or password."
        ? 401
        : errorMessage === "Your owner account is awaiting approval." ||
            errorMessage === "Your agent account is not active."
          ? 403
          : 500;

    return res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
}
