// backend/src/controllers/booking.controller.ts
import { Request, Response } from "express";
import { bookingOtpService } from "../services/booking-otp.service";
function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Booking request failed."; }

export const createBooking = async (req: Request, res: Response) => {
  try {
    const { fullName, email, phone, additionalPhone, fieldId, slotId, slotIds, date, termsAccepted, needsOpponents } = req.body;
    const result = await bookingOtpService.requestCode({ fullName, email, phone, additionalPhone, fieldId, slotId, slotIds, date, termsAccepted, needsOpponents });
    return res.status(200).json({ message: "Verification code sent. The selected slots are not reserved until the code is verified.", ...result });
  } catch (error) {
    const message = errorMessage(error);
    const status = /already|reserved|one hour|valid|belongs|available|provide|required|not found|taken|consecutive|duration|choose|select|slots|gap/i.test(message) ? 409 : 500;
    return res.status(status).json({ message });
  }
};

export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const requestId = String(req.body.requestId || "");
    const code = String(req.body.code || "");
    if (!requestId || !/^\d{6}$/.test(code)) return res.status(400).json({ message: "Booking request and a six-digit code are required." });
    const { booking, payment } = await bookingOtpService.verifyCodeAndCreateBooking(requestId, code);
    const { paymentCode: _privateCode, ...safeBooking } = booking;
    return res.status(201).json({
      message: "Email verified. Your booking and payment are approved and confirmed.",
      booking: safeBooking, payment,
    });
  } catch (error) { return res.status(400).json({ message: errorMessage(error) }); }
};
