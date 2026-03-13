import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { getSlotsByDate } from "../controllers/slot.controller";

const router = Router();

router.use(authMiddleware);
router.get("/", getSlotsByDate);

export default router;
 