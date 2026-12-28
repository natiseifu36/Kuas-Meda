// backend/src/routes/publicRoutes.ts

import { Router } from "express";
import prisma from "../config/prisma";
import {
  availableFields,
  availableSlots,
} from "../controllers/publicController";

const router = Router();

router.get("/owner-agreement", async (_req, res) => {
  try {
    const agreement = await prisma.ownerAgreementTemplate.findFirst({
      where: { isActive: true },
      orderBy: { approvedAt: "desc" },
      select: { version: true, content: true, approvedAt: true },
    });
    if (!agreement) return res.status(404).json({ message: "Owner agreement is not available yet. Please contact Kuas-Meda support." });
    return res.json(agreement);
  } catch (error) {
    console.error("Could not load active owner agreement:", error);
    return res.status(500).json({ message: "Could not load the owner agreement." });
  }
});

router.get("/available-fields", availableFields);
router.get("/available-slots", availableSlots);

export default router;
