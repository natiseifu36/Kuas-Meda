// backend/src/controllers/register.controller.ts
import { Request, Response } from "express";
import {
  createUserWithFields,
  isUniqueConstraintError,
} from "../services/register.service";
import emailService from "../services/email.service";

export async function registerUser(req: Request, res: Response) {
  try {
    const user = await createUserWithFields(req.body);

    // Send welcome email but DO NOT break registration if it fails
    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL,
        to: user.email,
        subject: "Registration Successful",
        html: `
          <h2>Welcome To Kuas-Meda App ${user.full_name}!</h2>
          <p>Your registration was successful.</p>
          <p>Please wait for admin approval.</p>
        `,
      });
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
      // Do NOT return error here
    }

    // Send response only once
    return res.status(201).json({
      success: true,
      data: user,
      message: "User registered successfully.",
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({
        success: false,
        message: "A user with this email or phone number already exists.",
      });
    }

    if (error instanceof Error && (error.message.includes("required") || error.message.includes("valid") || error.message.includes("accept") || error.message.includes("agreement") || error.message.includes("field must"))) {
      return res.status(400).json({ success: false, message: error.message });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  }
}
