// backend/src/routes/owner.routes.ts
import { Router } from "express";
import { authMiddleware, requireRoles } from "../middlewares/auth.middleware";
import { UserRole } from "@prisma/client";
import { getOwnerDashboard } from "../controllers/owner.controller";

const router = Router();

router.use(authMiddleware);

router.get("/dashboard/:fieldSlug", requireRoles(UserRole.Owner), getOwnerDashboard);

export default router; 