// backend/src/routes/changePassword.routes.ts 
import { Router } from "express";
import { changePasswordController } from "../controllers/changePassword.controller";
import { authMiddleware } from "../middlewares/auth.middleware"; // optional JWT check

const router = Router();

router.post("/", authMiddleware, changePasswordController);

export default router;
 