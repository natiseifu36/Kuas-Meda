// backend/src/routes/adminRoutes.ts
import { Router } from "express";
import {
  getDashboard,
  getFieldsWithBookingStatus,
} from "../controllers/admin.controller";
import {
  getPendingOwnersService,
  approveOwner,
  rejectOwner,
} from "../controllers/owners.controller";
import { authMiddleware, requireRoles } from "../middlewares/auth.middleware";
import { UserRole } from "@prisma/client";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// Dashboard - Admins only
router.get("/dashboard", requireRoles(UserRole.Admin), getDashboard);

// Fields with booking status - Admins and Owners
router.get(
  "/fields-booking-status",
  requireRoles(UserRole.Admin, UserRole.Owner),
  getFieldsWithBookingStatus,
);

// Approve/reject owners - Admins only
router.get("/owners/pending", requireRoles(UserRole.Admin), getPendingOwnersService);
router.post("/owners/:id/approve", requireRoles(UserRole.Admin), approveOwner);
router.post("/owners/:id/reject", requireRoles(UserRole.Admin), rejectOwner);

export default router;
