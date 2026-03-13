// backend/src/routes/payment.routes.ts
import { Router } from "express";
import { getPaymentsDashboard } from "../controllers/payment.controller";
import { authMiddleware } from "../middlewares/auth.middleware";

const router = Router();

router.get("/dashboard", authMiddleware, getPaymentsDashboard);

export default router;
