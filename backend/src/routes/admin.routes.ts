// backend/src/routes/adminRoutes.ts
import { Router } from "express";
import {
  getDashboard,
  getFieldsWithBookingStatus,
  getSlotsForField,
  getAgents,
  createAgent,
} from "../controllers/admin.controller";
import {
  getPendingOwnersService,
  getApprovedOwnersService,
  verifyOwnerInspection,
  recordOwnerAgreement,
  approveOwner,
  rejectOwner,
  assignFieldInspectionAgent,
  approveInspectedField,
} from "../controllers/owners.controller";
import { authMiddleware, requireRoles, requireFieldAccess } from "../middlewares/auth.middleware";
import { UserRole } from "@prisma/client";

const router = Router();
router.use(authMiddleware);

router.get("/dashboard", requireRoles(UserRole.Admin), getDashboard);
router.get("/agents", requireRoles(UserRole.Admin), getAgents);
router.post("/agents", requireRoles(UserRole.Admin), createAgent);
router.get("/fields", requireRoles(UserRole.Admin, UserRole.Owner), getFieldsWithBookingStatus);
router.get(
  "/fields/slots/:fieldId",
  requireRoles(UserRole.Admin, UserRole.Owner),
  requireFieldAccess("fieldId"),
  getSlotsForField,
);

router.get("/owners/pending", requireRoles(UserRole.Admin), getPendingOwnersService);
router.get("/owners/approved", requireRoles(UserRole.Admin), getApprovedOwnersService);
router.patch("/fields/:fieldId/inspection/assign", requireRoles(UserRole.Admin), assignFieldInspectionAgent);
router.post("/fields/:fieldId/approve", requireRoles(UserRole.Admin), approveInspectedField);
router.patch("/owners/:id/inspection", requireRoles(UserRole.Admin), verifyOwnerInspection);
router.patch("/owners/:id/agreement", requireRoles(UserRole.Admin), recordOwnerAgreement);
router.post("/owners/:id/approve", requireRoles(UserRole.Admin), approveOwner);
router.post("/owners/:id/reject", requireRoles(UserRole.Admin), rejectOwner);

export default router;
