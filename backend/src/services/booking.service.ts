// backend/src/services/booking.service.ts
import prisma from "../config/prisma";
import crypto from "crypto";
import otpService from "./otp.service";
import emailService from "./email.service";

interface BookingInput {
  fullName: string;
  email: string;
  phone: string;
  additionalPhone?: string;
  fieldId: string;
  slotId: string;
  date: string | Date;
  termsAccepted: boolean;
}

const PAYMENT_CODE_TTL_MS = 10 * 60 * 1000;
const MINIMUM_BOOKING_NOTICE_MS = 60 * 60 * 1000;

class BookingService {
  async createBookingWithPayment(input: BookingInput) {
    const fullName = String(input.fullName || "").trim();
    const email = String(input.email || "").trim().toLowerCase();
    const phone = String(input.phone || "").replace(/[\\s-]/g, "");
    const additionalPhone = input.additionalPhone
      ? String(input.additionalPhone).replace(/[\\s-]/g, "")
      : undefined;

    if (!fullName || !email || !phone || !input.fieldId || !input.slotId) {
      throw new Error("Please provide all required booking details.");
    }
    if (input.termsAccepted !== true) throw new Error("You must accept the booking terms to continue.");
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
      throw new Error("Please provide a valid email address.");
    }
    if (!/^(\\+251|0)9\\d{8}$/.test(phone)) {
      throw new Error("Enter a valid Ethiopian mobile number.");
    }
    if (additionalPhone && !/^(\\+251|0)9\\d{8}$/.test(additionalPhone)) {
      throw new Error("Enter a valid additional Ethiopian mobile number.");
    }

    let user = await prisma.user.findFirst({
      where: { OR: [{ email }, { phone }] },
    });

    if (user && (user.email !== email || user.phone !== phone)) {
      throw new Error("This email and phone number belong to different customer records. Contact support.");
    }

    if (!user) {
      user = await prisma.user.create({
        data: {
          full_name: fullName,
          email,
          phone,
          additional_phone: additionalPhone,
          role: "User",
        },
      });
    }

    const paymentCode = otpService.generateOtp(6);
    const now = new Date();
    const booking = await prisma.$transaction(async (tx) => {
      // Serialize reservations for a slot so two simultaneous requests cannot both reserve it.
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "Slot"
        WHERE "id" = ${input.slotId} AND "fieldId" = ${input.fieldId}
        FOR UPDATE
      `;
      if (!lockedRows.length) throw new Error("The selected time slot was not found.");

      const slot = await tx.slot.findUnique({
        where: { id: input.slotId },
        include: { field: { include: { owner: true } } },
      });
      if (!slot || slot.fieldId !== input.fieldId) {
        throw new Error("The selected time slot does not belong to this field.");
      }
      if (slot.field.owner.approval !== "approved" || slot.field.owner.first_login) {
        throw new Error("This field is not currently available for public booking.");
      }
      if (slot.startTime.getTime() < now.getTime() + MINIMUM_BOOKING_NOTICE_MS) {
        throw new Error("Bookings must be made at least one hour before the start time.");
      }
      if (slot.endTime <= slot.startTime) throw new Error("The selected time slot is invalid.");

      // Expire abandoned payment attempts and release their locks.
      const staleBefore = new Date(now.getTime() - PAYMENT_CODE_TTL_MS);
      const staleBookings = await tx.booking.findMany({
        where: { slotId: slot.id, status: "pending", createdAt: { lte: staleBefore } },
        select: { id: true },
      });
      if (staleBookings.length) {
        const staleIds = staleBookings.map((item) => item.id);
        await tx.payment.updateMany({
          where: { bookingId: { in: staleIds }, status: "PENDING" },
          data: { status: "FAILED" },
        });
        await tx.booking.updateMany({
          where: { id: { in: staleIds }, status: "pending" },
          data: { status: "cancelled", paymentCode: null },
        });
      }
      await tx.slotLock.deleteMany({
        where: { slotId: slot.id, lockedUntil: { lte: now } },
      });

      if (slot.userId) throw new Error("This time slot has already been booked.");
      const activeBooking = await tx.booking.findFirst({
        where: {
          slotId: slot.id,
          status: { in: ["pending", "confirmed"] },
          createdAt: { gt: staleBefore },
        },
      });
      if (activeBooking) throw new Error("This time slot is temporarily reserved or already booked.");

      const durationHours =
        (slot.endTime.getTime() - slot.startTime.getTime()) / 3_600_000;
      const amount = Number(slot.field.price) * durationHours;
      const vat = amount * 0.15;
      const serviceCharge = amount * 0.05;
      const total = amount + vat + serviceCharge;

      const created = await tx.booking.create({
        data: {
          fieldId: slot.fieldId,
          slotId: slot.id,
          userId: user!.id,
          date: slot.startTime,
          status: "pending",
          paymentCode: crypto.createHash("sha256").update(paymentCode).digest("hex"),
          termsAccepted: true,
          totalPrice: total,
        },
        include: { user: true, field: true, slot: true },
      });

      const payment = await tx.payment.create({
        data: {
          bookingId: created.id,
          fieldId: slot.fieldId,
          amount,
          vat,
          serviceCharge,
          total,
          status: "PENDING",
        },
      });

      await tx.slotLock.create({
        data: {
          fieldId: slot.fieldId,
          slotId: slot.id,
          date: slot.startTime,
          lockedUntil: new Date(now.getTime() + PAYMENT_CODE_TTL_MS),
        },
      });

      return { booking: created, payment };
    });

    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL,
        to: email,
        subject: "Your Kuas-Meda booking payment code",
        html: `
          <h2>Hello ${fullName.replace(/[<>]/g, "")}</h2>
          <p>Your six-digit Kuas-Meda booking code is:</p>
          <h1 style="letter-spacing:6px">${paymentCode}</h1>
          <p>Enter this code in the booking page within 10 minutes to complete this booking.</p>
          <p><strong>Important:</strong> This code confirms the booking code step. It is not an independent confirmation from Telebirr that money was received.</p>
          <p>Kuas-Meda Team</p>
        `,
      });
    } catch (error) {
      await prisma.$transaction([
        prisma.booking.updateMany({
          where: { id: booking.booking.id, status: "pending" },
          data: { status: "cancelled", paymentCode: null },
        }),
        prisma.payment.updateMany({
          where: { bookingId: booking.booking.id, status: "PENDING" },
          data: { status: "FAILED" },
        }),
        prisma.slotLock.deleteMany({ where: { slotId: input.slotId } }),
      ]);
      console.error("Booking code email delivery failed:", error);
      throw new Error("We could not send your booking code. Please check your email address or try again.");
    }

    return booking;
  }

  async verifyPaymentWithDetails(bookingId: string, code: string) {
    if (!/^\\d{6}$/.test(String(code))) throw new Error("Enter the six-digit code.");

    const result = await prisma.$transaction(async (tx) => {
      const initial = await tx.booking.findUnique({ where: { id: bookingId } });
      if (!initial) throw new Error("Booking not found.");

      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "Slot" WHERE "id" = ${initial.slotId} FOR UPDATE
      `;
      if (!lockedRows.length) throw new Error("The reserved slot no longer exists.");

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { user: true, field: true, slot: true },
      });
      if (!booking) throw new Error("Booking not found.");
      if (booking.status !== "pending") throw new Error("This booking is no longer awaiting payment.");
      const suppliedHash = crypto.createHash("sha256").update(code).digest("hex");
      const storedHash = booking.paymentCode || "";
      const codeMatches = storedHash.length === suppliedHash.length &&
        crypto.timingSafeEqual(Buffer.from(storedHash), Buffer.from(suppliedHash));
      if (!codeMatches) throw new Error("Invalid six-digit code.");
      if (Date.now() - booking.createdAt.getTime() > PAYMENT_CODE_TTL_MS) {
        await tx.booking.update({ where: { id: bookingId }, data: { status: "cancelled", paymentCode: null } });
        await tx.payment.updateMany({ where: { bookingId, status: "PENDING" }, data: { status: "FAILED" } });
        await tx.slotLock.deleteMany({ where: { slotId: booking.slotId } });
        return { expired: true as const };
      }

      const lock = await tx.slotLock.findFirst({
        where: { slotId: booking.slotId, lockedUntil: { gt: new Date() } },
      });
      if (!lock) throw new Error("Your temporary reservation expired. Please start a new booking.");

      const payment = await tx.payment.findFirst({ where: { bookingId } });
      if (!payment || payment.status !== "PENDING") throw new Error("Payment record is not awaiting confirmation.");

      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: { status: "confirmed", paymentCode: null },
        include: { user: true, field: true, slot: true },
      });
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: { status: "CONFIRMED" },
      });
      await tx.slot.update({
        where: { id: booking.slotId },
        data: { userId: booking.userId },
      });
      await tx.slotLock.deleteMany({ where: { slotId: booking.slotId } });

      return { expired: false as const, updatedBooking, payment: updatedPayment };
    });

    if (result.expired) throw new Error("This code has expired. Please start a new booking.");

    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL,
        to: result.updatedBooking.user.email,
        subject: "Kuas-Meda booking confirmation",
        html: `
          <h2>Hello ${result.updatedBooking.user.full_name.replace(/[<>]/g, "")}</h2>
          <p>Your booking code was accepted and your booking is confirmed in Kuas-Meda.</p>
          <p><strong>Field:</strong> ${result.updatedBooking.field.field_name}</p>
          <p><strong>Date:</strong> ${result.updatedBooking.slot.startTime.toLocaleDateString()}</p>
          <p><strong>Time:</strong> ${result.updatedBooking.slot.startTime.toLocaleTimeString()} - ${result.updatedBooking.slot.endTime.toLocaleTimeString()}</p>
          <p><strong>Total:</strong> ${result.payment.total} ETB</p>
          <p><strong>Booking reference:</strong> ${result.updatedBooking.id}</p>
        `,
      });
    } catch (error) {
      console.error("Booking confirmation email failed:", error);
    }

    return result;
  }
}

export const bookingService = new BookingService();
