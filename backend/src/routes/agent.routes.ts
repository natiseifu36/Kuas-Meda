// backend/src/routes/agent.routes.ts
import { Router } from "express";
import {
  getAgentDashboard,
  assignIssueToAgent,
  resolveIssue,
  getAssignedFieldInspections,
  submitFieldInspection,
} from "../controllers/agent.Controller";
import { authMiddleware, requireRoles } from "../middlewares/auth.middleware"; // <-- fixed
import { UserRole } from "@prisma/client";
import { recordOwnerVisitCompletion } from "../controllers/onboarding.controller";

const router = Router();

// All routes require authentication and Agent role
router.use(authMiddleware, requireRoles(UserRole.Agent)); // <-- fixed

// GET /agent/dashboard
router.get("/dashboard", getAgentDashboard);
router.get("/field-inspections", getAssignedFieldInspections);
router.post("/field-inspections/:id", submitFieldInspection);
router.post("/owners/:ownerId/visit-completion", recordOwnerVisitCompletion);

// PATCH /agent/issue/:id/assign
router.patch("/issue/:id/assign", assignIssueToAgent);

// PATCH /agent/issue/:id/resolve
router.patch("/issue/:id/resolve", resolveIssue);

export default router;
