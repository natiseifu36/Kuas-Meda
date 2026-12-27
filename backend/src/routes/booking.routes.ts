// backend/src/routes/booking.routes.ts
import express from "express";
import {
  createBooking,
  resendBookingCode,
  verifyPayment,
} from "../controllers/booking.controller";

const router = express.Router();

router.post("/create", createBooking);
router.post("/resend-code", resendBookingCode);
router.post("/verify-payment", verifyPayment);

export default router;
