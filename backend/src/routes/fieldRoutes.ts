// backend/src/routes/fieldRoutes.ts
import { Router } from "express";
import { authMiddleware, requireRoles, requireFieldAccess } from "../middlewares/auth.middleware";
import { UserRole } from "@prisma/client";
import {
  getFields,
  createField,
  updateField,
  deleteField,
} from "../controllers/field.controller";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// Unified GET for admin & owner
router.get("/", getFields);

// Admin-only routes
router.post("/", requireRoles(UserRole.Admin), createField);
router.put("/:id", requireRoles(UserRole.Admin, UserRole.Owner), requireFieldAccess("id"), updateField);
router.delete("/:id", requireRoles(UserRole.Admin), deleteField);

export default router;
