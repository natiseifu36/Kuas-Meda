import { Router } from "express";
import { authMiddleware, requireRoles } from "../middlewares/auth.middleware";
import { UserRole } from "@prisma/client";
import { getSlotsByDate, generateSlotsForField } from "../controllers/slot.controller";

const router = Router();

router.use(authMiddleware, requireRoles(UserRole.Admin, UserRole.Owner));
router.get("/", getSlotsByDate);
router.post("/generate", generateSlotsForField);

export default router;
