import prisma from "../config/prisma";
import crypto from "crypto";
import otpGenerator from "./otp.service";
import emailService from "./email.service";
import { findOpponentJoinCandidate } from "./opponent-booking.rules";
import { calculateBookingTotals } from "./booking-pricing";

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const MINIMUM_NOTICE_MS = 60 * 60 * 1000;
const isTestOtpMode = process.env.NODE_ENV === "test" && process.env.KUAS_MEDA_TEST_MODE === "true";
function generateBookingOtp() {
  if (!isTestOtpMode) return otpGenerator.generateOtp(6);
  const testCode = process.env.BOOKING_OTP_TEST_CODE || "";
  if (!/^\d{6}$/.test(testCode)) throw new Error("Test OTP mode requires a six-digit BOOKING_OTP_TEST_CODE.");
  return testCode;
}
interface BookingRequestInput {
  fullName: string; email: string; phone: string; additionalPhone?: string;
  fieldId: string; slotId?: string; slotIds?: string[]; date: string | Date;
  termsAccepted: boolean; needsOpponents?: boolean;
}
function normalizeSlotIds(input: BookingRequestInput): string[] {
  const ids = Array.isArray(input.slotIds) ? input.slotIds : input.slotId ? [input.slotId] : [];
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error("Select a valid range of available slots.");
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
    const phone = String(input.phone || "").replace(/[\s-]/g, "");
    const additionalPhone = input.additionalPhone ? String(input.additionalPhone).replace(/[\s-]/g, "") : undefined;
    const slotIds = normalizeSlotIds(input);
    if (!fullName || !email || !phone || !input.fieldId || input.termsAccepted !== true) throw new Error("Please provide all required booking details and accept the terms.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please provide a valid email address.");
    if (!/^(\+251|0)9\d{8}$/.test(phone)) throw new Error("Enter a valid Ethiopian mobile number.");
    if (additionalPhone && !/^(\+251|0)9\d{8}$/.test(additionalPhone)) throw new Error("Enter a valid additional Ethiopian mobile number.");

    const field = await prisma.field.findFirst({ where: { id: input.fieldId }, include: { owner: true } });
    if (!field) throw new Error("The selected field was not found.");
    if (field.owner.approval !== "approved" || field.owner.first_login) throw new Error("This field is not currently available for public booking.");
    if (slotIds.length < field.minBookingSlots || slotIds.length > field.maxBookingSlots) throw new Error(`Choose between ${field.minBookingSlots} and ${field.maxBookingSlots} slots for this field.`);
    const slots = await prisma.slot.findMany({ where: { id: { in: slotIds }, fieldId: input.fieldId }, orderBy: { startTime: "asc" } });
    if (slots.length !== slotIds.length) throw new Error("One or more selected slots are unavailable.");
    assertContinuous(slots, field.slotDurationMinutes);
    const now = new Date();
    if (slots[0].startTime.getTime() < now.getTime() + MINIMUM_NOTICE_MS) throw new Error("Bookings must be made at least one hour before the start time.");
    const selectedIds = [...slotIds].sort();
    const existingBookings = await prisma.booking.findMany({
      where: { fieldId: input.fieldId, status: { in: ["pending", "confirmed"] },
        OR: [{ slotId: { in: slotIds } }, { slots: { some: { slotId: { in: slotIds } } } }] },
      include: { slots: { select: { slotId: true } } },
    });
    const bookingsForSlot = (slotId: string) => existingBookings.filter(b => b.slotId === slotId || b.slots.some(link => link.slotId === slotId));
    const perSlotBookings = slots.map(s => bookingsForSlot(s.id));
    const opponentCandidate = findOpponentJoinCandidate(perSlotBookings, selectedIds);
    const isJoiningOpponentRequest = Boolean(opponentCandidate);
    if (!isJoiningOpponentRequest && (slots.some(s => s.userId) || perSlotBookings.some(list => list.length > 0))) {
      throw new Error("One or more selected slots are already booked.");
    }

    // Keep an existing unexpired request for this same email/field instead of invalidating
    // a code that may already be in the customer's inbox after a repeated button press.
    const existing = await prisma.bookingOtp.findFirst({
      where: { email, fieldId: input.fieldId, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
    });
    if (existing) {
      const sameSlots = (existing.slotIds.length ? existing.slotIds : [existing.slotId]).slice().sort().join("|") === slotIds.slice().sort().join("|");
      const sameCustomer = existing.fullName === fullName && existing.phone === phone &&
        existing.additionalPhone === (additionalPhone || null) && existing.needsOpponents === (input.needsOpponents === true);
      if (!sameSlots || !sameCustomer) {
        throw new Error("A different booking verification is already active for this email and field. Use its email code or wait for it to expire.");
      }
      return {
        requestId: existing.id,
        codeExpiresInSeconds: Math.max(0, Math.ceil((existing.expiresAt.getTime() - now.getTime()) / 1000)),
        resendAfterSeconds: Math.max(0, Math.ceil((existing.createdAt.getTime() + OTP_RESEND_COOLDOWN_MS - now.getTime()) / 1000)),
        ...(isTestOtpMode ? { testCode: generateBookingOtp() } : {}),
      };
    }
    const code = generateBookingOtp();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);
    const request = await prisma.$transaction(async tx => {
      // Serialize competing OTP requests for the same slot range.
      await tx.$queryRawUnsafe('SELECT "id" FROM "Slot" WHERE "id" = ANY($1::text[]) ORDER BY "id" FOR UPDATE', slotIds);
      const activeOtp = await tx.bookingOtp.findMany({ where: { fieldId: input.fieldId, expiresAt: { gt: now }, OR: [{ slotId: { in: slotIds } }, { slotIds: { hasSome: slotIds } }] } });
      if (activeOtp.length) throw new Error("One or more selected slots are temporarily reserved while another customer verifies a booking.");
      const activeLocks = await tx.slotLock.findMany({ where: { slotId: { in: slotIds }, lockedUntil: { gt: now } } });
      if (activeLocks.length) throw new Error("One or more selected slots are temporarily reserved.");
      const currentBookings = await tx.booking.findMany({
        where: { fieldId: input.fieldId, status: { in: ["pending", "confirmed"] }, OR: [{ slotId: { in: slotIds } }, { slots: { some: { slotId: { in: slotIds } } } }] },
        include: { slots: { select: { slotId: true } } },
      });
      const forSlot = (id: string) => currentBookings.filter(item => item.slotId === id || item.slots.some(link => link.slotId === id));
      const perSlot = slots.map(slot => forSlot(slot.id));
      const joining = Boolean(findOpponentJoinCandidate(perSlot, selectedIds));
      if (!joining && (slots.some(slot => slot.userId) || perSlot.some(list => list.length))) throw new Error("One or more selected slots are already booked.");
      const created = await tx.bookingOtp.create({ data: {
        fullName, email, phone, additionalPhone: additionalPhone || null, fieldId: input.fieldId,
        slotId: slots[0].id, slotIds, needsOpponents: input.needsOpponents === true, termsAccepted: true,
        codeHash: crypto.createHash("sha256").update(code).digest("hex"), expiresAt,
      }});
      await tx.slotLock.createMany({ data: slots.map(slot => ({ id: created.id + ":" + slot.id, fieldId: input.fieldId, slotId: slot.id, date: slot.startTime, lockedUntil: expiresAt })) });
      return created;
    });    try {
      if (!isTestOtpMode) await emailService.sendEmail({
        from: process.env.FROM_EMAIL, to: email, subject: "Your Kuas-Meda booking verification code",
        html: `<h2>Hello ${fullName.replace(/[<>]/g, "")}</h2><p>Your six-digit Kuas-Meda verification code is:</p><h1 style="letter-spacing:6px">${code}</h1><p>Enter this code within 10 minutes to approve your booking.</p><p>Verifying confirms your booking and marks its payment as approved in Kuas-Meda. No Telebirr step is required.</p><p>Kuas-Meda Team</p>`,
      });
    } catch (error) {
      await prisma.$transaction([prisma.slotLock.deleteMany({ where: { id: { startsWith: request.id + ":" } } }), prisma.bookingOtp.deleteMany({ where: { id: request.id } })]);
      console.error("Booking OTP email delivery failed:", error);
      const providerMessage = error instanceof Error ? error.message : "";
      if (providerMessage.includes("You can only send testing emails to your own email address")) {
        throw new Error("Email testing is restricted by Resend: OTPs can only be sent to the email address registered to the Resend account until a sending domain is verified. Verify a domain in Resend to send codes to other customers.");
      }
      if (providerMessage.includes("RESEND_API_KEY is not configured")) {
        throw new Error("Booking email is not configured on the server. Add the Resend API key in the backend environment settings.");
      }
      const safeReason = providerMessage.replace(/\s+/g, " ").slice(0, 240);
      throw new Error(safeReason
        ? `Gmail could not send the booking code: ${safeReason}`
        : "We couldn't send your booking code because the email provider rejected the request. Please try again shortly.");
    }
    return { requestId: request.id, codeExpiresInSeconds: 600, resendAfterSeconds: 60, ...(isTestOtpMode ? { testCode: code } : {}) };
  }

  async resendCode(requestId: string) {
    const request = await prisma.bookingOtp.findUnique({ where: { id: requestId } });
    if (!request) throw new Error("This booking request is no longer available. Please start the booking again.");
    const now = new Date();
    if (request.expiresAt <= now) {
      throw new Error("This verification code has expired. Please start the booking again.");
    }
    const cooldownEndsAt = new Date(request.createdAt.getTime() + OTP_RESEND_COOLDOWN_MS);
    if (cooldownEndsAt > now) {
      const seconds = Math.ceil((cooldownEndsAt.getTime() - now.getTime()) / 1000);
      throw new Error(`Please wait ${seconds} seconds before requesting another code.`);
    }
    const code = generateBookingOtp();
    const previousCodeHash = request.codeHash;
    const previousExpiresAt = request.expiresAt;
    const previousCreatedAt = request.createdAt;
    const nextExpiresAt = new Date(now.getTime() + OTP_TTL_MS);
    const nextCodeHash = crypto.createHash("sha256").update(code).digest("hex");
    const updated = await prisma.bookingOtp.updateMany({
      where: { id: requestId, createdAt: previousCreatedAt, expiresAt: { gt: now } },
      data: { codeHash: nextCodeHash, expiresAt: nextExpiresAt, createdAt: now },
    });
    if (updated.count !== 1) throw new Error("A code was just requested. Please wait 60 seconds before trying again.");
    await prisma.slotLock.updateMany({ where: { id: { startsWith: requestId + ":" } }, data: { lockedUntil: nextExpiresAt } });
    try {
      if (!isTestOtpMode) await emailService.sendEmail({
        from: process.env.FROM_EMAIL, to: request.email, subject: "Your new Kuas-Meda booking verification code",
        html: `<h2>Hello ${request.fullName.replace(/[<>]/g, "")}</h2><p>Your new six-digit Kuas-Meda verification code is:</p><h1 style="letter-spacing:6px">${code}</h1><p>Enter this code within 10 minutes to approve your booking. Your previous code is no longer valid.</p><p>Verifying confirms your booking and marks its payment as approved in Kuas-Meda.</p><p>Kuas-Meda Team</p>`,
      });
    } catch (error) {
      // Restore the last code and its original expiry if the email provider rejects the retry.
      await prisma.bookingOtp.updateMany({
        where: { id: requestId, codeHash: nextCodeHash },
        data: { codeHash: previousCodeHash, expiresAt: previousExpiresAt, createdAt: previousCreatedAt },
      });
      await prisma.slotLock.updateMany({
        where: { id: { startsWith: requestId + ":" } },
        data: { lockedUntil: previousExpiresAt },
      });
      console.error("Booking OTP resend failed:", error);
      const providerMessage = error instanceof Error ? error.message.replace(/\s+/g, " ").slice(0, 240) : "";
      throw new Error(providerMessage
        ? `Gmail could not send the new booking code: ${providerMessage}. Your previous code is still valid.`
        : "We couldn't send the new email. Your previous code is still valid. Please try again.");
    }
    return { requestId, codeExpiresInSeconds: 600, resendAfterSeconds: 60, ...(isTestOtpMode ? { testCode: code } : {}) };
  }

  async verifyCodeAndCreateBooking(requestId: string, code: string) {
    if (!requestId || !/^\d{6}$/.test(String(code))) throw new Error("Booking request and a six-digit code are required.");
    const request = await prisma.bookingOtp.findUnique({ where: { id: requestId } });
    if (!request) throw new Error("Booking verification request not found. Please start again.");
    if (request.expiresAt <= new Date()) {
      await prisma.$transaction([prisma.slotLock.deleteMany({ where: { id: { startsWith: requestId + ":" } } }), prisma.bookingOtp.deleteMany({ where: { id: requestId } })]);
      throw new Error("This code has expired. You can request a new code or start the booking again.");
    }
    const suppliedHash = crypto.createHash("sha256").update(code).digest("hex");
    if (request.codeHash.length !== suppliedHash.length || !crypto.timingSafeEqual(Buffer.from(request.codeHash), Buffer.from(suppliedHash))) throw new Error("Invalid six-digit code. Check the email and try again.");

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
      await tx.slotLock.deleteMany({ where: { id: { startsWith: requestId + ":" } } });
      for (const s of slots) {
        await tx.slotLock.deleteMany({ where: { slotId: s.id, lockedUntil: { lte: now } } });
        const lock = await tx.slotLock.findFirst({ where: { slotId: s.id, lockedUntil: { gt: now } } });
        if (lock) throw new Error("A selected slot is temporarily reserved. Please try again.");
      }
      const activeBookings = await tx.booking.findMany({
        where: { fieldId: request.fieldId, status: { in: ["pending", "confirmed"] },
          OR: [{ slotId: { in: ids } }, { slots: { some: { slotId: { in: ids } } } }] },
        include: { slots: { select: { slotId: true } } },
      });
      const selectedIds = [...ids].sort();
      const bookingsForSlot = (slotId: string) => activeBookings.filter(b => b.slotId === slotId || b.slots.some(link => link.slotId === slotId));
      const perSlotBookings = slots.map(s => bookingsForSlot(s.id));
      const opponentBooking = findOpponentJoinCandidate(perSlotBookings, selectedIds);
      const isJoiningOpponentRequest = Boolean(opponentBooking);
      if (!isJoiningOpponentRequest && (slots.some(s => s.userId) || perSlotBookings.some(list => list.length > 0))) {
        throw new Error("A selected slot has just been taken. Please choose another time.");
      }
      const [emailUser, phoneUser] = await Promise.all([
        tx.user.findUnique({ where: { email: request.email } }), tx.user.findUnique({ where: { phone: request.phone } }),
      ]);
      const userId = emailUser && phoneUser && emailUser.id === phoneUser.id ? emailUser.id : null;
      const opponentsMultiplier = (request.needsOpponents || isJoiningOpponentRequest) ? 0.5 : 1;
      const { amount, vat, serviceCharge, total } = calculateBookingTotals(
        Number(field.price),
        ids.length * field.slotDurationMinutes,
        opponentsMultiplier,
      );
      const booking = await tx.booking.create({ data: {
        fieldId: field.id, slotId: slots[0].id, userId, customerFullName: request.fullName,
        customerEmail: request.email, customerPhone: request.phone, date: slots[0].startTime,
        status: "confirmed", emailVerifiedAt: now, paymentCode: null, termsAccepted: request.termsAccepted,
        totalPrice: total, needsOpponents: isJoiningOpponentRequest ? false : request.needsOpponents,
        slots: { create: slots.map(s => ({ slotId: s.id })) },
      }, include: { user: true, field: true, slot: true, slots: { include: { slot: true } } } });
      const payment = await tx.payment.create({ data: { bookingId: booking.id, fieldId: field.id, amount, vat, serviceCharge, total, status: "CONFIRMED" } });
      if (isJoiningOpponentRequest && opponentBooking) {
        await tx.booking.update({ where: { id: opponentBooking.id }, data: { needsOpponents: false } });
      } else {
        await tx.slot.updateMany({ where: { id: { in: ids } }, data: { userId: userId ?? booking.id } });
      }
      await tx.bookingOtp.delete({ where: { id: requestId } });
      return { booking, payment };
    });
  }
}
export const bookingOtpService = new BookingOtpService();
