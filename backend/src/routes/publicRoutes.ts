// backend/src/routes/publicRoutes.ts

import { Router } from "express";
import {
  availableFields,
  availableSlots,
} from "../controllers/publicController";

const router = Router();

router.get("/available-fields", availableFields);
router.get("/available-slots", availableSlots);

export default router;
