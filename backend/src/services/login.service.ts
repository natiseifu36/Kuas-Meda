// services/login.service.ts
import jwt from "jsonwebtoken";
import prisma from "../config/prisma";
import { verifyPassword } from "../config/hash";

interface LoginRequest {
  email: string;
  password: string;
}

const JWT_SECRET = process.env.JWT_SECRET || "supersecret"; // ensure JWT_SECRET is in .env

export async function loginUser({ email, password }: LoginRequest) {
  // 1️⃣ Find user by email
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("User not found");

  // 2️⃣ Check password
  if (!user.password) throw new Error("User has no password set");
  const validPassword = await verifyPassword(password, user.password);
  if (!validPassword) throw new Error("Invalid password");

  // 3️⃣ Create JWT token (include role so auth middleware can authorize admin routes)
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: "1h" },
  );

  // 4️⃣ Return user info & token
  const { password: _, ...userData } = user; // remove password
  return {
    user: {
      ...userData,
      firstTimeLogin: user.first_login, // important for frontend routing
    },
    token,
  };
}
