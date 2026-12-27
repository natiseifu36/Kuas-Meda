import { Request, Response } from "express";
import { loginUser } from "../services/login.service";

export async function loginController(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    // Call service to authenticate user
    const { user, token } = await loginUser({ email, password });

    // Successful login
    res.status(200).json({
      success: true,
      message: "Login successful",
      user,
      token,
    });
  } catch (err: unknown) {
    // Log full backend error
    const errorMessage =
      err instanceof Error ? err.message : "Login failed. Please try again.";
    console.error("Login error:", errorMessage);

    // Return full error to frontend
    res.status(400).json({
      success: false,
      message: `Login error: network problem`, // include prefix so UI shows full error
    });
  }
}
