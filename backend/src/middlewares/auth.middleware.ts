// backend/src/middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "@prisma/client";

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
