// backend/src/routes/owner.routes.ts
import { Router } from "express";
import { authMiddleware, requireRoles } from "../middlewares/auth.middleware";
import { UserRole } from "@prisma/client";
import { getOwnerDashboard } from "../controllers/owner.controller";
import {
  createOwnerEmployee,
  getOwnerEmployeeFields,
  getOwnerEmployees,
  setOwnerEmployeeActive,
} from "../controllers/employee.controller";

const router = Router();

router.use(authMiddleware);

router.get("/dashboard/:fieldSlug", requireRoles(UserRole.Owner), getOwnerDashboard);
router.get("/employee-fields", requireRoles(UserRole.Owner), getOwnerEmployeeFields);
router.get("/employees", requireRoles(UserRole.Owner), getOwnerEmployees);
router.post("/employees", requireRoles(UserRole.Owner), createOwnerEmployee);
router.patch("/employees/:employeeId/active", requireRoles(UserRole.Owner), setOwnerEmployeeActive);

export default router; 