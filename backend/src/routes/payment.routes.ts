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

// Payment administration exposes cross-owner financial data and is admin-only.
router.use(authMiddleware, requireRoles(UserRole.Admin));

router.get("/dashboard", getPaymentsDashboard);
router.get("/", getPayments);
router.post("/", createPayment);
router.patch("/:id/confirm", confirmPayment);
router.patch("/:id/fail", failPayment);

export default router;
