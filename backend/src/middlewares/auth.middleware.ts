// backend/src/middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import prisma from "../config/prisma";

interface JwtPayload {
  id: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: { id: string; role: UserRole };
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return secret;
}

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = authorization.slice("Bearer ".length).trim();
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const payload = jwt.verify(token, getJwtSecret()) as JwtPayload;
    if (!payload.id || !Object.values(UserRole).includes(payload.role)) {
      return res.status(401).json({ message: "Invalid authentication token" });
    }

    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("JWT_SECRET")) {
      console.error(error.message);
      return res.status(500).json({ message: "Authentication is not configured on this server." });
    }
    return res.status(401).json({ message: "Unauthorized" });
  }
}

export function requireRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    return next();
  };
}

/** Prevent an owner from reading another owner's field schedule. */
export function requireFieldAccess(paramName = "fieldId") {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return res.status(401).json({ message: "Unauthorized" });
      if (req.user.role === UserRole.Admin) return next();
      const fieldId = String(req.params[paramName] || "");
      if (!fieldId) return res.status(400).json({ message: "Field ID is required." });
      const field = await prisma.field.findUnique({ where: { id: fieldId }, select: { ownerId: true } });
      if (!field) return res.status(404).json({ message: "Field not found." });
      if (req.user.role !== UserRole.Owner || field.ownerId !== req.user.id) {
        return res.status(403).json({ message: "You cannot access this field." });
      }
      return next();
    } catch (error) {
      console.error("Field access check failed:", error);
      return res.status(500).json({ message: "Unable to verify field access." });
    }
  };
}
