import prisma from "../config/prisma";
import crypto from "crypto";
import otpGenerator from "./otp.service";
import emailService from "./email.service";

const OTP_TTL_MS = 10 * 60 * 1000;
const MINIMUM_NOTICE_MS = 60 * 60 * 1000;
interface BookingRequestInput {
  fullName: string; email: string; phone: string; additionalPhone?: string;
  fieldId: string; slotId?: string; slotIds?: string[]; date: string | Date;
  termsAccepted: boolean; needsOpponents?: boolean;
}
function normalizeSlotIds(input: BookingRequestInput): string[] {
  const ids = Array.isArray(input.slotIds) ? input.slotIds : input.slotId ? [input.slotId] : [];
  if (!ids.length || ids.length > 24 || new Set(ids).size !== ids.length) throw new Error("Select a valid range of available slots.");
  return ids;
}
function assertContinuous(slots: Array<{startTime: Date; endTime: Date}>, durationMinutes: number) {
  for (let i = 0; i < slots.length; i++) {
    const duration = (slots[i].endTime.getTime() - slots[i].startTime.getTime()) / 60000;
    if (duration !== durationMinutes) throw new Error("A selected slot does not match this field's slot duration.");
    if (i && slots[i - 1].endTime.getTime() !== slots[i].startTime.getTime()) throw new Error("Choose consecutive slots without gaps.");
  }
}
export class BookingOtpService {
  async requestCode(input: BookingRequestInput) {
    const fullName = String(input.fullName || "").trim();
    const email = String(input.email || "").trim().toLowerCase();
    const phone = String(input.phone || "").replace(/[\\s-]/g, "");
    const additionalPhone = input.additionalPhone ? String(input.additionalPhone).replace(/[\\s-]/g, "") : undefined;
    const slotIds = normalizeSlotIds(input);
    if (!fullName || !email || !phone || !input.fieldId || input.termsAccepted !== true) throw new Error("Please provide all required booking details and accept the terms.");
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) throw new Error("Please provide a valid email address.");
    if (!/^(\\+251|0)9\\d{8}$/.test(phone)) throw new Error("Enter a valid Ethiopian mobile number.");
    if (additionalPhone && !/^(\\+251|0)9\\d{8}$/.test(additionalPhone)) throw new Error("Enter a valid additional Ethiopian mobile number.");

    const field = await prisma.field.findFirst({ where: { id: input.fieldId }, include: { owner: true } });
    if (!field) throw new Error("The selected field was not found.");
    if (field.owner.approval !== "approved" || field.owner.first_login) throw new Error("This field is not currently available for public booking.");
    if (slotIds.length < field.minBookingSlots || slotIds.length > field.maxBookingSlots) throw new Error(`Choose between ${field.minBookingSlots} and ${field.maxBookingSlots} slots for this field.`);
    const slots = await prisma.slot.findMany({ where: { id: { in: slotIds }, fieldId: input.fieldId }, orderBy: { startTime: "asc" } });
    if (slots.length !== slotIds.length) throw new Error("One or more selected slots are unavailable.");
    assertContinuous(slots, field.slotDurationMinutes);
    const now = new Date();
    if (slots[0].startTime.getTime() < now.getTime() + MINIMUM_NOTICE_MS) throw new Error("Bookings must be made at least one hour before the start time.");
    if (slots.some(s => s.userId)) throw new Error("One or more selected slots have already been booked.");
    const active = await Promise.all(slots.map(async s => {
      const [lock, booking] = await Promise.all([
        prisma.slotLock.findFirst({ where: { slotId: s.id, lockedUntil: { gt: now } } }),
        prisma.booking.findFirst({ where: { OR: [{ slotId: s.id }, { slots: { some: { slotId: s.id } } }], status: { in: ["pending", "confirmed"] } } }),
      ]);
      return Boolean(lock || booking);
    }));
    if (active.some(Boolean)) throw new Error("One or more selected slots are reserved or already booked.");

    await prisma.bookingOtp.deleteMany({ where: { email, fieldId: input.fieldId } });
    const code = otpGenerator.generateOtp(6);
    const request = await prisma.bookingOtp.create({ data: {
      fullName, email, phone, additionalPhone: additionalPhone || null,
      fieldId: input.fieldId, slotId: slots[0].id, slotIds, needsOpponents: input.needsOpponents === true, termsAccepted: true,
      codeHash: crypto.createHash("sha256").update(code).digest("hex"),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    }});
    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL, to: email, subject: "Your Kuas-Meda booking verification code",
        html: `<h2>Hello ${fullName.replace(/[<>]/g, "")}</h2><p>Your six-digit Kuas-Meda verification code is:</p><h1 style="letter-spacing:6px">${code}</h1><p>Enter this code within 10 minutes to approve your booking.</p><p>Verifying confirms your booking and marks its payment as approved in Kuas-Meda. No Telebirr step is required.</p><p>Kuas-Meda Team</p>`,
      });
    } catch (error) {
      await prisma.bookingOtp.deleteMany({ where: { id: request.id } });
      console.error("Booking OTP email delivery failed:", error);
      throw new Error("We could not send your booking code. Please check your email address or try again.");
    }
    return { requestId: request.id, codeExpiresInSeconds: 600 };
  }

  async verifyCodeAndCreateBooking(requestId: string, code: string) {
    if (!requestId || !/^\\d{6}$/.test(String(code))) throw new Error("Booking request and a six-digit code are required.");
    const request = await prisma.bookingOtp.findUnique({ where: { id: requestId } });
    if (!request) throw new Error("Booking verification request not found. Please start again.");
    if (request.expiresAt <= new Date()) {
      await prisma.bookingOtp.deleteMany({ where: { id: requestId } });
      throw new Error("This code has expired. Please start a new booking.");
    }
    const suppliedHash = crypto.createHash("sha256").update(code).digest("hex");
    if (request.codeHash.length !== suppliedHash.length || !crypto.timingSafeEqual(Buffer.from(request.codeHash), Buffer.from(suppliedHash))) throw new Error("Invalid six-digit code.");

    return prisma.$transaction(async tx => {
      const ids = request.slotIds.length ? request.slotIds : [request.slotId];
      const locked = await tx.$queryRaw<Array<{id:string}>>`SELECT "id" FROM "Slot" WHERE "id" = ANY(${ids}) ORDER BY "id" FOR UPDATE`;
      if (locked.length !== ids.length) throw new Error("One or more selected slots no longer exist.");
      const slots = await tx.slot.findMany({ where: { id: { in: ids }, fieldId: request.fieldId }, orderBy: { startTime: "asc" }, include: { field: { include: { owner: true } } } });
      if (slots.length !== ids.length) throw new Error("One or more selected slots no longer exist.");
      const field = slots[0].field;
      if (field.owner.approval !== "approved" || field.owner.first_login) throw new Error("This field is not currently available for public booking.");
      if (ids.length < field.minBookingSlots || ids.length > field.maxBookingSlots) throw new Error("The selected booking duration no longer meets this field's rules.");
      assertContinuous(slots, field.slotDurationMinutes);
      const now = new Date();
      if (slots[0].startTime.getTime() < now.getTime() + MINIMUM_NOTICE_MS) throw new Error("Bookings must be made at least one hour before the start time.");
      for (const s of slots) {
        await tx.slotLock.deleteMany({ where: { slotId: s.id, lockedUntil: { lte: now } } });
        const [lock, booking] = await Promise.all([
          tx.slotLock.findFirst({ where: { slotId: s.id, lockedUntil: { gt: now } } }),
          tx.booking.findFirst({ where: { OR: [{ slotId: s.id }, { slots: { some: { slotId: s.id } } }], status: { in: ["pending", "confirmed"] } } }),
        ]);
        if (s.userId || lock || booking) throw new Error("A selected slot has just been taken. Please choose another time.");
      }
      const [emailUser, phoneUser] = await Promise.all([
        tx.user.findUnique({ where: { email: request.email } }), tx.user.findUnique({ where: { phone: request.phone } }),
      ]);
      const userId = emailUser && phoneUser && emailUser.id === phoneUser.id ? emailUser.id : null;
      const durationHours = ids.length * field.slotDurationMinutes / 60;
      const amount = Number(field.price) * durationHours, vat = amount * 0.15, serviceCharge = amount * 0.05, total = amount + vat + serviceCharge;
      const booking = await tx.booking.create({ data: {
        fieldId: field.id, slotId: slots[0].id, userId, customerFullName: request.fullName,
        customerEmail: request.email, customerPhone: request.phone, date: slots[0].startTime,
        status: "confirmed", emailVerifiedAt: now, paymentCode: null, termsAccepted: request.termsAccepted,
        totalPrice: total, needsOpponents: request.needsOpponents,
        slots: { create: slots.map(s => ({ slotId: s.id })) },
      }, include: { user: true, field: true, slot: true, slots: { include: { slot: true } } } });
      const payment = await tx.payment.create({ data: { bookingId: booking.id, fieldId: field.id, amount, vat, serviceCharge, total, status: "CONFIRMED" } });
      await tx.slot.updateMany({ where: { id: { in: ids } }, data: { userId: userId ?? booking.id } });
      await tx.bookingOtp.delete({ where: { id: requestId } });
      return { booking, payment };
    });
  }
}
export const bookingOtpService = new BookingOtpService();
