// backend/src/routes/issue.routes.ts
import { Router } from "express";
import * as issueController from "../controllers/issue.controller";
import { authMiddleware } from "../middlewares/auth.middleware";

const router = Router();

// ======================
// USERS: CREATE ISSUE
// ======================
router.post("/create", issueController.createIssue);

// ======================
// ADMIN: ASSIGN / REASSIGN ISSUE
// ======================
router.post("/assign/:issueId", authMiddleware, issueController.assignIssue);

// ======================
// ADMIN: RESOLVE ISSUE
// ======================
router.post("/resolve/:issueId", authMiddleware, issueController.resolveIssue);

// ======================
// GET ISSUES BASED ON ROLE
// ======================
router.get("/list", authMiddleware, issueController.getIssues);
router.get("/agents", authMiddleware, issueController.getAgents);

export default router;
