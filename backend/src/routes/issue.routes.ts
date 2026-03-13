// backend/src/routes/issue.routes.ts
import { Router } from "express";
import {
  fetchIssues,
  changeIssueStatus,
} from "../controllers/issue.controller";
import { authMiddleware } from "../middlewares/auth.middleware"; // named import

const router = Router();

router.use(authMiddleware);

router.get("/", fetchIssues);
router.patch("/:id", changeIssueStatus);

export default router;