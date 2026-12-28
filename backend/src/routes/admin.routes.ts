// backend/src/routes/adminRoutes.ts
import { Router } from "express";
import {
  getDashboard,
  getFieldsWithBookingStatus,
  getSlotsForField,
  getAgents,
  createAgent,
  updateAgentAvailability,
  updateAgentLocation,
  resetAgentPassword,
} from "../controllers/admin.controller";
import {
  getPendingOwnersService,
  getApprovedOwnersService,
  recordOwnerAgreement,
  approveOwner,
  rejectOwner,
  assignFieldInspectionAgent,
  approveInspectedField,
} from "../controllers/owners.controller";
import { authMiddleware, requireRoles, requireFieldAccess } from "../middlewares/auth.middleware";
import { UserRole } from "@prisma/client";
import { getOwnerAgreementAdmin, publishOwnerAgreement } from "../controllers/onboarding.controller";

const router = Router();
router.use(authMiddleware);

router.get("/dashboard", requireRoles(UserRole.Admin, UserRole.Owner, UserRole.Agent), getDashboard);
router.get("/agents", requireRoles(UserRole.Admin), getAgents);
router.post("/agents", requireRoles(UserRole.Admin), createAgent);
router.patch("/agents/:id/availability", requireRoles(UserRole.Admin), updateAgentAvailability);
router.patch("/agents/:id/location", requireRoles(UserRole.Admin), updateAgentLocation);
router.post("/agents/:id/reset-password", requireRoles(UserRole.Admin), resetAgentPassword);
router.get("/fields", requireRoles(UserRole.Admin, UserRole.Owner), getFieldsWithBookingStatus);
router.get(
  "/fields/slots/:fieldId",
  requireRoles(UserRole.Admin, UserRole.Owner),
  requireFieldAccess("fieldId"),
  getSlotsForField,
);

router.get("/owner-agreement", requireRoles(UserRole.Admin), getOwnerAgreementAdmin);
router.put("/owner-agreement", requireRoles(UserRole.Admin), publishOwnerAgreement);
router.get("/owners/pending", requireRoles(UserRole.Admin), getPendingOwnersService);
router.get("/owners/approved", requireRoles(UserRole.Admin), getApprovedOwnersService);
router.patch("/fields/:fieldId/inspection/assign", requireRoles(UserRole.Admin), assignFieldInspectionAgent);
router.post("/fields/:fieldId/approve", requireRoles(UserRole.Admin), approveInspectedField);
router.patch("/owners/:id/agreement", requireRoles(UserRole.Admin), recordOwnerAgreement);
router.post("/owners/:id/approve", requireRoles(UserRole.Admin), approveOwner);
router.post("/owners/:id/reject", requireRoles(UserRole.Admin), rejectOwner);

export default router;
