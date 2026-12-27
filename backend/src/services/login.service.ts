// backend/src/services/login.service.ts
import jwt from "jsonwebtoken";
import prisma from "../config/prisma";
import { verifyPassword } from "../config/hash";

interface LoginRequest {
  email: string;
  password: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Server authentication is not configured. Set a JWT_SECRET of at least 32 characters.");
  }
  return secret;
}

export async function loginUser({ email, password }: LoginRequest) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail || !password) throw new Error("Email and password are required.");

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (!user || !user.password) throw new Error("Invalid email or password.");

  const validPassword = await verifyPassword(password, user.password);
  if (!validPassword) throw new Error("Invalid email or password.");

  if (user.role === "Owner" && user.approval !== "approved") {
    throw new Error("Your owner account is awaiting approval.");
  }
  if (user.role === "Agent" && user.approval !== "approved") {
    throw new Error("Your agent account is not active.");
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: "1h" },
  );

  const { password: _password, ...userData } = user;
  return {
    user: { ...userData, firstTimeLogin: user.first_login },
    token,
  };
}
