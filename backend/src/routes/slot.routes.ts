import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import {
  getSlotsByDate,
  generateSlotsForField,
} from "../controllers/slot.controller";

const router = Router();

router.use(authMiddleware);
router.get("/", getSlotsByDate);
router.post("/generate", generateSlotsForField);

export default router;
