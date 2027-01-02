// backend/src/services/login.service.ts
import jwt from "jsonwebtoken";
import prisma from "../config/prisma";
import { verifyPassword } from "../config/hash";
import { createFieldSlug, normalizeFieldSlug } from "../utils/fieldSlug";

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
  if (user.role === "Employee") {
    if (!user.isActive || user.approval !== "approved" || !user.employeeOwnerId) {
      throw new Error("Your employee account is inactive. Contact the field owner.");
    }
    const owner = await prisma.user.findFirst({
      where: { id: user.employeeOwnerId, role: "Owner", approval: "approved", isActive: true },
      select: { id: true },
    });
    if (!owner) throw new Error("Your field owner's account is not active.");
    const assignmentCount = await prisma.employeeFieldAssignment.count({ where: { employeeId: user.id } });
    if (!assignmentCount) throw new Error("Your account has no assigned field. Contact the field owner.");
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: "1h" },
  );

  const { password: _password, ...userData } = user;
  let defaultFieldSlug: string | null = null;
  if (user.role === "Owner") {
    const publicFields = await prisma.field.findMany({ where: { onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved" } }, select: { id: true, ownerId: true, field_name: true }, orderBy: { createdAt: "asc" } });
    const counts = new Map<string, number>();
    publicFields.forEach((field) => { const base = normalizeFieldSlug(field.field_name); counts.set(base, (counts.get(base) ?? 0) + 1); });
    const firstOwnedField = publicFields.find((field) => field.ownerId === user.id);
    if (firstOwnedField) defaultFieldSlug = createFieldSlug(firstOwnedField.field_name, firstOwnedField.id, (counts.get(normalizeFieldSlug(firstOwnedField.field_name)) ?? 0) > 1);
  }
  return {
    user: { ...userData, firstTimeLogin: user.first_login, defaultFieldSlug },
    token,
  };
}
