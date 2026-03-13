// backend/src/routes/owner.routes.ts
import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { getOwnerDashboard } from "../controllers/owner.controller";

const router = Router();

router.use(authMiddleware);

router.get("/dashboard", getOwnerDashboard);

export default router; 