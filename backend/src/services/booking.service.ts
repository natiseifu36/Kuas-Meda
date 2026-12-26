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

/** Expire pending bookings whose temporary slot hold has elapsed. */
export async function expireStaleReservations(now = new Date()) {
  await prisma.$transaction(async (tx) => {
    const expiredLocks = await tx.slotLock.findMany({
      where: { lockedUntil: { lte: now } },
      select: { slotId: true },
    });
    const expiredSlotIds = [...new Set(expiredLocks.map((item) => item.slotId))];
    await tx.slotLock.deleteMany({ where: { lockedUntil: { lte: now } } });
    if (!expiredSlotIds.length) return;

    const activeLocks = await tx.slotLock.findMany({
      where: { slotId: { in: expiredSlotIds }, lockedUntil: { gt: now } },
      select: { slotId: true },
    });
    const activeIds = new Set(activeLocks.map((item) => item.slotId));
    const unlockedIds = expiredSlotIds.filter((id) => !activeIds.has(id));
    if (!unlockedIds.length) return;

    const pending = await tx.booking.findMany({
      where: { slotId: { in: unlockedIds }, status: "pending" },
      select: { id: true },
    });
    const bookingIds = pending.map((item) => item.id);
    if (!bookingIds.length) return;

    await tx.payment.updateMany({
      where: { bookingId: { in: bookingIds }, status: "PENDING" },
      data: { status: "FAILED" },
    });
    await tx.booking.updateMany({
      where: { id: { in: bookingIds }, status: "pending" },
      data: { status: "cancelled", paymentCode: null },
    });
  });
}

class BookingService {
  async createBookingWithPayment(input: BookingInput) {
    const fullName = String(input.fullName || "").trim();
    const email = String(input.email || "").trim().toLowerCase();
    const phone = String(input.phone || "").replace(/[\s-]/g, "");
    const additionalPhone = input.additionalPhone
      ? String(input.additionalPhone).replace(/[\s-]/g, "")
      : undefined;

    if (!fullName || !email || !phone || !input.fieldId || !input.slotId) {
      throw new Error("Please provide all required booking details.");
    }
    if (input.termsAccepted !== true) throw new Error("You must accept the booking terms to continue.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please provide a valid email address.");
    }
    if (!/^(\+251|0)9\d{8}$/.test(phone)) {
      throw new Error("Enter a valid Ethiopian mobile number.");
    }
    if (additionalPhone && !/^(\+251|0)9\d{8}$/.test(additionalPhone)) {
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

      // A reservation is active only while its lock is active. Once it expires,
      // cancel the pending attempt and release the slot for another customer.
      await tx.slotLock.deleteMany({ where: { slotId: slot.id, lockedUntil: { lte: now } } });
      const activeLock = await tx.slotLock.findFirst({
        where: { slotId: slot.id, lockedUntil: { gt: now } },
      });
      if (!activeLock) {
        const staleBookings = await tx.booking.findMany({
          where: { slotId: slot.id, status: "pending" },
          select: { id: true },
        });
        const staleIds = staleBookings.map((item) => item.id);
        if (staleIds.length) {
          await tx.payment.updateMany({
            where: { bookingId: { in: staleIds }, status: "PENDING" },
            data: { status: "FAILED" },
          });
          await tx.booking.updateMany({
            where: { id: { in: staleIds }, status: "pending" },
            data: { status: "cancelled", paymentCode: null },
          });
        }
      }
      if (slot.userId) throw new Error("This time slot has already been booked.");
      const activeBooking = await tx.booking.findFirst({
        where: { slotId: slot.id, status: { in: ["pending", "confirmed"] } },
      });
      if (activeLock || activeBooking) throw new Error("This time slot is temporarily reserved or already booked.");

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

  /** Verifies the customer's email only; it never confirms a Telebirr payment. */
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
      if (!booking || booking.status !== "pending") throw new Error("This booking is no longer pending.");
      if (booking.emailVerifiedAt) throw new Error("This email has already been verified.");
      const suppliedHash = crypto.createHash("sha256").update(code).digest("hex");
      const storedHash = booking.paymentCode || "";
      const matches = storedHash.length === suppliedHash.length &&
        crypto.timingSafeEqual(Buffer.from(storedHash), Buffer.from(suppliedHash));
      if (!matches) throw new Error("Invalid six-digit code.");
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
      if (!payment || payment.status !== "PENDING") throw new Error("Payment record is not pending.");

      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: { paymentCode: null, emailVerifiedAt: new Date() },
        include: { user: true, field: true, slot: true },
      });
      await tx.slotLock.update({
        where: { id: lock.id },
        data: { lockedUntil: new Date(Date.now() + PAYMENT_CODE_TTL_MS) },
      });
      return { expired: false as const, updatedBooking, payment };
    });

    if (result.expired) throw new Error("This code has expired. Please start a new booking.");
    return result;
  }
}

export const bookingService = new BookingService();
