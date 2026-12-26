// backend/src/controllers/booking.controller.ts
import { Request, Response } from "express";
import { bookingService } from "../services/booking.service";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Booking request failed.";
}

export const createBooking = async (req: Request, res: Response) => {
  try {
    const { fullName, email, phone, additionalPhone, fieldId, slotId, date, termsAccepted } = req.body;
    if (!fullName || !email || !phone || !fieldId || !slotId || !date || termsAccepted !== true) {
      return res.status(400).json({ message: "Missing required booking details." });
    }
    const result = await bookingService.createBookingWithPayment({
      fullName, email, phone, additionalPhone, fieldId, slotId, date, termsAccepted,
    });
    const { paymentCode: _privateCode, ...safeBooking } = result.booking;
    return res.status(201).json({
      message: "Booking temporarily reserved. A six-digit code was sent to your email.",
      booking: safeBooking,
      payment: result.payment,
      codeExpiresInSeconds: 600,
    });
  } catch (error) {
    const message = errorMessage(error);
    const status = /already|reserved|one hour|valid|belongs|available|different customer|provide|required|not found/i.test(message)
      ? 409
      : 500;
    return res.status(status).json({ message });
  }
};

export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const bookingId = String(req.body.bookingId || "");
    const code = String(req.body.code || "");
    if (!bookingId || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Booking ID and a six-digit code are required." });
    }
    const { updatedBooking, payment } =
      await bookingService.verifyPaymentWithDetails(bookingId, code);
    return res.json({
      message: "Email verified. Booking remains pending until Telebirr payment is independently verified by an administrator.",
      booking: updatedBooking,
      payment,
    });
  } catch (error) {
    return res.status(400).json({ message: errorMessage(error) });
  }
};
