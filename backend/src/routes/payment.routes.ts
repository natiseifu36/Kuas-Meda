// backend/src/routes/payment.routes.ts
import { Router } from "express";
import {
  getPayments,
  getPaymentsDashboard,
  confirmPayment,
  failPayment,
  createPayment,
} from "../controllers/payment.controller";
import { authMiddleware } from "../middlewares/auth.middleware";

const router = Router(); 

// Dashboard summary
router.get("/dashboard", authMiddleware, getPaymentsDashboard);

// CRUD operations
router.get("/", authMiddleware, getPayments);
router.post("/", authMiddleware, createPayment);
router.patch("/:id/confirm", authMiddleware, confirmPayment);
router.patch("/:id/fail", authMiddleware, failPayment);

export default router;