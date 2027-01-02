import { Router } from "express";
import { UserRole } from "@prisma/client";
import { authMiddleware, requireRoles } from "../middlewares/auth.middleware";
import { checkInBookingByQr, getEmployeeAssignedFields } from "../controllers/employee.controller";

const router = Router();

router.use(authMiddleware, requireRoles(UserRole.Employee));
router.get("/fields", getEmployeeAssignedFields);
router.post("/check-in", checkInBookingByQr);

export default router;
