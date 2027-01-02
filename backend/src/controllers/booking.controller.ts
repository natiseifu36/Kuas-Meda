// backend/src/controllers/booking.controller.ts
import { Request, Response } from "express";
import { bookingOtpService } from "../services/booking-otp.service";
function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Booking request failed."; }

export const createBooking = async (req: Request, res: Response) => {
  try {
    const { fullName, email, phone, additionalPhone, fieldId, slotId, slotIds, date, termsAccepted, needsOpponents } = req.body;
    const result = await bookingOtpService.requestCode({ fullName, email, phone, additionalPhone, fieldId, slotId, slotIds, date, termsAccepted, needsOpponents });
    return res.status(200).json({ message: "Verification code sent. Your selected slots are temporarily reserved for 10 minutes while you verify the code.", ...result });
  } catch (error) {
    const message = errorMessage(error);
    const status = /wait \d+ seconds|just requested/i.test(message) ? 429 : /already|reserved|one hour|valid|belongs|available|provide|required|not found|taken|consecutive|duration|choose|select|slots|gap|already been sent/i.test(message) ? 409 : 500;
    return res.status(status).json({ message });
  }
};

export const resendBookingCode = async (req: Request, res: Response) => {
  try {
    const requestId = String(req.body.requestId || "");
    if (!requestId) return res.status(400).json({ message: "Booking verification request is missing." });
    const result = await bookingOtpService.resendCode(requestId);
    return res.status(200).json({ message: "A new verification code has been sent.", ...result });
  } catch (error) {
    const message = errorMessage(error);
    const status = /wait|just requested/i.test(message) ? 429 : /no longer available|not found/i.test(message) ? 404 : 500;
    return res.status(status).json({ message });
  }
};

export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const requestId = String(req.body.requestId || "");
    const code = String(req.body.code || "");
    if (!requestId || !/^\d{6}$/.test(code)) return res.status(400).json({ message: "Booking request and a six-digit code are required." });
    const { booking, payment, confirmationEmailSent } = await bookingOtpService.verifyCodeAndCreateBooking(requestId, code);
    const { paymentCode: _privateCode, ...safeBooking } = booking;
    return res.status(201).json({
      message: "Email verified. Your booking and payment are approved and confirmed.",
      booking: safeBooking, payment, confirmationEmailSent,
    });
  } catch (error) { return res.status(400).json({ message: errorMessage(error) }); }
};
