// backend/src/controllers/booking.controller.ts
import { Request, Response } from "express";
import { bookingService } from "../services/booking.service";

export const createBooking = async (req: Request, res: Response) => {
  try {
    const { fullName, email, phone, additionalPhone, fieldId, slotId, date } =
      req.body;

    if (!fullName || !email || !phone || !fieldId || !slotId || !date) {
      return res.status(400).json({
        message: "Missing required fields",
      });
    }

    // 1️⃣ Create booking AND payment in one call
    const { booking, payment } = await bookingService.createBookingWithPayment({
      fullName,
      email,
      phone,
      additionalPhone,
      fieldId,
      slotId,
      date,
    });

    res.status(201).json({
      message: "Booking created, OTP sent",
      booking,
      payment, // payment details included
    });
  } catch (err: any) {
    console.error(err);

    res.status(500).json({
      message: err.message || "Booking creation failed",
    });
  }
};

export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const { bookingId, code } = req.body;

    if (!bookingId || !code) {
      return res.status(400).json({
        message: "bookingId and code are required",
      });
    }

    // 1️⃣ Verify OTP and confirm booking
    const { updatedBooking, payment } =
      await bookingService.verifyPaymentWithDetails(bookingId, code);

    res.json({
      message: "Payment verified, booking confirmed",
      booking: updatedBooking,
      payment, // now contains the updated payment with status "CONFIRMED"
    });
  } catch (err: any) {
    console.error(err);

    res.status(500).json({
      message: err.message || "OTP verification failed",
    });
  }
};