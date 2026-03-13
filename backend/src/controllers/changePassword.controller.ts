// backend/src/controllers/changePassword.controller.ts
import { Request, Response } from "express";
import { changeUserPassword } from "../services/changePassword.service";

export const changePasswordController = async (
  req: Request & {
    user?: { id: string; role: import("@prisma/client").UserRole };
  },
  res: Response,
) => {
  try {
    if (!req.user) throw new Error("User not found");

    const { id: userId } = req.user;
    const { oldPassword, newPassword } = req.body;

    const result = await changeUserPassword(userId, newPassword, oldPassword);

    res.status(200).json({
      success: true,
      first_login: false,
      message: result.message,
    });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      first_login: true,
      message: err?.message,
    });
  }
};
