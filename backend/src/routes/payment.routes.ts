// backend/src/routes/payment.routes.ts
import { Router } from "express";
import {
  getPayments,
  getPaymentsDashboard,
  confirmPayment,
  failPayment,
  createPayment,
} from "../controllers/payment.controller";
import { authMiddleware, requireRoles } from "../middlewares/auth.middleware";
import { UserRole } from "@prisma/client";

const router = Router();

router.use(authMiddleware);

// Cross-owner payment administration remains admin-only. Owners may read only
// payments for fields they own; the controller applies that owner scope.
router.get("/dashboard", requireRoles(UserRole.Admin), getPaymentsDashboard);
router.get("/", requireRoles(UserRole.Admin, UserRole.Owner), getPayments);
router.post("/", requireRoles(UserRole.Admin), createPayment);
router.patch("/:id/confirm", requireRoles(UserRole.Admin), confirmPayment);
router.patch("/:id/fail", requireRoles(UserRole.Admin), failPayment);

export default router;
