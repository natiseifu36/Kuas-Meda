import prisma from "../config/prisma";
import crypto from "crypto";
import otpGenerator from "./otp.service";
import emailService from "./email.service";

const OTP_TTL_MS = 10 * 60 * 1000;
const MINIMUM_NOTICE_MS = 60 * 60 * 1000;
interface BookingRequestInput {
  fullName: string; email: string; phone: string; additionalPhone?: string;
  fieldId: string; slotId: string; date: string | Date; termsAccepted: boolean;
}
export class BookingOtpService {
  async requestCode(input: BookingRequestInput) {
    const fullName = String(input.fullName || "").trim();
    const email = String(input.email || "").trim().toLowerCase();
    const phone = String(input.phone || "").replace(/[\\s-]/g, "");
    const additionalPhone = input.additionalPhone ? String(input.additionalPhone).replace(/[\\s-]/g, "") : undefined;
    if (!fullName || !email || !phone || !input.fieldId || !input.slotId || input.termsAccepted !== true) throw new Error("Please provide all required booking details and accept the terms.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please provide a valid email address.");
    if (!/^(\+251|0)9\d{8}$/.test(phone)) throw new Error("Enter a valid Ethiopian mobile number.");
    if (additionalPhone && !/^(\+251|0)9\d{8}$/.test(additionalPhone)) throw new Error("Enter a valid additional Ethiopian mobile number.");

    // Read-only availability check: no booking, payment, or slot lock is created before OTP verification.
    const slot = await prisma.slot.findFirst({ where: { id: input.slotId, fieldId: input.fieldId }, include: { field: { include: { owner: true } } } });
    if (!slot) throw new Error("The selected time slot was not found.");
    if (slot.field.owner.approval !== "approved" || slot.field.owner.first_login) throw new Error("This field is not currently available for public booking.");
    if (slot.startTime.getTime() < Date.now() + MINIMUM_NOTICE_MS) throw new Error("Bookings must be made at least one hour before the start time.");
    if (slot.endTime <= slot.startTime) throw new Error("The selected time slot is invalid.");
    if (slot.userId) throw new Error("This time slot has already been booked.");
    const now = new Date();
    const [activeLock, activeBooking] = await Promise.all([
      prisma.slotLock.findFirst({ where: { slotId: slot.id, lockedUntil: { gt: now } } }),
      prisma.booking.findFirst({ where: { slotId: slot.id, status: { in: ["pending", "confirmed"] } } }),
    ]);
    if (activeLock || activeBooking) throw new Error("This time slot is temporarily reserved or already booked.");

    await prisma.bookingOtp.deleteMany({ where: { email, slotId: slot.id } });
    const code = otpGenerator.generateOtp(6);
    const request = await prisma.bookingOtp.create({ data: {
      fullName, email, phone, additionalPhone: additionalPhone || null,
      fieldId: slot.fieldId, slotId: slot.id, termsAccepted: true,
      codeHash: crypto.createHash("sha256").update(code).digest("hex"),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    }});
    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL, to: email, subject: "Your Kuas-Meda booking verification code",
        html: `<h2>Hello ${fullName.replace(/[<>]/g, "")}</h2><p>Your six-digit Kuas-Meda verification code is:</p><h1 style="letter-spacing:6px">${code}</h1><p>Enter this code within 10 minutes to approve your booking.</p><p><strong>Verifying this code confirms your booking and marks its payment as approved in Kuas-Meda. No Telebirr step is required.</strong></p><p>Kuas-Meda Team</p>`,
      });
    } catch (error) {
      await prisma.bookingOtp.deleteMany({ where: { id: request.id } });
      console.error("Booking OTP email delivery failed:", error);
      throw new Error("We could not send your booking code. Please check your email address or try again.");
    }
    return { requestId: request.id, codeExpiresInSeconds: 600 };
  }

  async verifyCodeAndCreateBooking(requestId: string, code: string) {
    if (!requestId || !/^\d{6}$/.test(String(code))) throw new Error("Booking request and a six-digit code are required.");
    const request = await prisma.bookingOtp.findUnique({ where: { id: requestId } });
    if (!request) throw new Error("Booking verification request not found. Please start again.");
    if (request.expiresAt <= new Date()) {
      await prisma.bookingOtp.deleteMany({ where: { id: requestId } });
      throw new Error("This code has expired. Please start a new booking.");
    }
    const suppliedHash = crypto.createHash("sha256").update(code).digest("hex");
    if (request.codeHash.length !== suppliedHash.length || !crypto.timingSafeEqual(Buffer.from(request.codeHash), Buffer.from(suppliedHash))) throw new Error("Invalid six-digit code.");

    return prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`SELECT "id" FROM "Slot" WHERE "id" = ${request.slotId} AND "fieldId" = ${request.fieldId} FOR UPDATE`;
      if (!lockedRows.length) throw new Error("The selected time slot no longer exists.");
      const now = new Date();
      const slot = await tx.slot.findUnique({ where: { id: request.slotId }, include: { field: { include: { owner: true } } } });
      if (!slot || slot.fieldId !== request.fieldId) throw new Error("The selected time slot no longer exists.");
      if (slot.field.owner.approval !== "approved" || slot.field.owner.first_login) throw new Error("This field is not currently available for public booking.");
      if (slot.startTime.getTime() < now.getTime() + MINIMUM_NOTICE_MS) throw new Error("Bookings must be made at least one hour before the start time.");
      await tx.slotLock.deleteMany({ where: { slotId: slot.id, lockedUntil: { lte: now } } });
      const [lock, activeBooking] = await Promise.all([
        tx.slotLock.findFirst({ where: { slotId: slot.id, lockedUntil: { gt: now } } }),
        tx.booking.findFirst({ where: { slotId: slot.id, status: { in: ["pending", "confirmed"] } } }),
      ]);
      if (slot.userId || lock || activeBooking) throw new Error("This time slot has just been taken. Please choose another available time.");
      const [emailUser, phoneUser] = await Promise.all([
        tx.user.findUnique({ where: { email: request.email } }), tx.user.findUnique({ where: { phone: request.phone } }),
      ]);
      const userId = emailUser && phoneUser && emailUser.id === phoneUser.id ? emailUser.id : null;
      const hours = (slot.endTime.getTime() - slot.startTime.getTime()) / 3600000;
      const amount = Number(slot.field.price) * hours, vat = amount * 0.15, serviceCharge = amount * 0.05, total = amount + vat + serviceCharge;
      const booking = await tx.booking.create({ data: {
        fieldId: slot.fieldId, slotId: slot.id, userId, customerFullName: request.fullName,
        customerEmail: request.email, customerPhone: request.phone, date: slot.startTime,
        status: "confirmed", emailVerifiedAt: now, paymentCode: null, termsAccepted: request.termsAccepted, totalPrice: total,
      }, include: { user: true, field: true, slot: true } });
      const payment = await tx.payment.create({ data: { bookingId: booking.id, fieldId: slot.fieldId, amount, vat, serviceCharge, total, status: "CONFIRMED" } });
      await tx.slot.update({
        where: { id: slot.id },
        // Slot.userId stores the booking marker for guest bookings.
        data: { userId: userId ?? booking.id },
      });
      await tx.bookingOtp.delete({ where: { id: requestId } });
      return { booking, payment };
    });
  }
}
export const bookingOtpService = new BookingOtpService();
