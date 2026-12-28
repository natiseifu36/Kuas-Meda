import assert from "node:assert/strict";
import prisma from "../config/prisma";
import { loginUser } from "../services/login.service";
import { bookingOtpService } from "../services/booking-otp.service";
import { calculateBookingTotals } from "../services/booking-pricing";

const TEST_PASSWORD = "KuasMedaTest!2026";
const TEST_OTP = process.env.BOOKING_OTP_TEST_CODE || "123456";
const FIELD_ID = "test-field-approved";
const NORMAL_SLOT_IDS = ["test-slot-smoke-normal-1", "test-slot-smoke-normal-2"];
const OPPONENT_SLOT_ID = "test-slot-smoke-opponents";
const RESEND_SLOT_ID = "test-slot-smoke-resend";
const EMAILS = [
  "smoke-normal@kuas-meda.test",
  "smoke-lock@kuas-meda.test",
  "smoke-opponent-one@kuas-meda.test",
  "smoke-opponent-two@kuas-meda.test",
  "smoke-opponent-three@kuas-meda.test",
  "smoke-resend@kuas-meda.test",
];

async function cleanSmokeData() {
  const bookings = await prisma.booking.findMany({ where: { customerEmail: { in: EMAILS } }, select: { id: true } });
  const bookingIds = bookings.map((booking) => booking.id);
  if (bookingIds.length) {
    await prisma.payment.deleteMany({ where: { bookingId: { in: bookingIds } } });
    await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
  }
  await prisma.bookingOtp.deleteMany({ where: { email: { in: EMAILS } } });
  await prisma.slotLock.deleteMany({ where: { fieldId: FIELD_ID, slotId: { in: [...NORMAL_SLOT_IDS, OPPONENT_SLOT_ID, RESEND_SLOT_ID] } } });
  await prisma.slot.updateMany({ where: { id: { in: [...NORMAL_SLOT_IDS, OPPONENT_SLOT_ID, RESEND_SLOT_ID] } }, data: { userId: null } });
}

export async function runTestSmokeChecks() {
  const passed: string[] = [];
  const failed: Array<{ name: string; error: string }> = [];
  const check = async (name: string, action: () => Promise<void>) => {
    try {
      await action();
      passed.push(name);
      console.info(`[KUAS TEST PASS] ${name}`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      failed.push({ name, error: reason });
      console.error(`[KUAS TEST FAIL] ${name}: ${reason}`);
    }
  };

  await check("Admin, agent, and approved owner login; pending owner is blocked", async () => {
    const [admin, agent, owner] = await Promise.all([
      loginUser({ email: "admin.test@kuas-meda.test", password: TEST_PASSWORD }),
      loginUser({ email: "agent.test@kuas-meda.test", password: TEST_PASSWORD }),
      loginUser({ email: "owner.approved@kuas-meda.test", password: TEST_PASSWORD }),
    ]);
    assert.equal(admin.user.role, "Admin");
    assert.equal(agent.user.role, "Agent");
    assert.equal(owner.user.role, "Owner");
    await assert.rejects(
      loginUser({ email: "owner.pending@kuas-meda.test", password: TEST_PASSWORD }),
      /awaiting approval/i,
    );
  });

  await cleanSmokeData();
  try {
    await check("Two consecutive slots can be reserved and confirmed with test OTP", async () => {
      const request = await bookingOtpService.requestCode({
        fullName: "Smoke Normal Customer",
        email: EMAILS[0],
        phone: "09123452001",
        fieldId: FIELD_ID,
        slotIds: NORMAL_SLOT_IDS,
        date: new Date(),
        termsAccepted: true,
        needsOpponents: false,
      });
      assert.equal((request as any).testCode, TEST_OTP);
      await assert.rejects(
        bookingOtpService.requestCode({
          fullName: "Smoke Competing Customer",
          email: EMAILS[1],
          phone: "09123452002",
          fieldId: FIELD_ID,
          slotIds: NORMAL_SLOT_IDS,
          date: new Date(),
          termsAccepted: true,
        }),
        /temporarily reserved/i,
      );
      await assert.rejects(bookingOtpService.resendCode(request.requestId), /wait/i);
      const result = await bookingOtpService.verifyCodeAndCreateBooking(request.requestId, TEST_OTP);
      assert.equal(result.booking.status, "confirmed");
      assert.equal(result.payment.status, "CONFIRMED");
      assert.equal(result.booking.slots.length, 2);
      const expected = calculateBookingTotals(4000, 120, 1);
      assert.equal(result.payment.total, expected.total);
    });

    await check("Two opponent seekers share one slot at half price; third customer is rejected", async () => {
      const firstRequest = await bookingOtpService.requestCode({
        fullName: "Smoke Opponent One",
        email: EMAILS[2],
        phone: "09123452003",
        fieldId: FIELD_ID,
        slotId: OPPONENT_SLOT_ID,
        date: new Date(),
        termsAccepted: true,
        needsOpponents: true,
      });
      const first = await bookingOtpService.verifyCodeAndCreateBooking(firstRequest.requestId, TEST_OTP);
      const secondRequest = await bookingOtpService.requestCode({
        fullName: "Smoke Opponent Two",
        email: EMAILS[3],
        phone: "09123452004",
        fieldId: FIELD_ID,
        slotId: OPPONENT_SLOT_ID,
        date: new Date(),
        termsAccepted: true,
        needsOpponents: false,
      });
      const second = await bookingOtpService.verifyCodeAndCreateBooking(secondRequest.requestId, TEST_OTP);
      const expectedShare = calculateBookingTotals(4000, 60, 0.5).total;
      assert.equal(first.payment.total, expectedShare);
      assert.equal(second.payment.total, expectedShare);
      await assert.rejects(
        bookingOtpService.requestCode({
          fullName: "Smoke Opponent Three",
          email: EMAILS[4],
          phone: "09123452005",
          fieldId: FIELD_ID,
          slotId: OPPONENT_SLOT_ID,
          date: new Date(),
          termsAccepted: true,
          needsOpponents: false,
        }),
        /already booked/i,
      );
    });

    await check("Resend endpoint enforces the 60-second cooldown", async () => {
      const request = await bookingOtpService.requestCode({
        fullName: "Smoke Resend Customer",
        email: EMAILS[5],
        phone: "09123452006",
        fieldId: FIELD_ID,
        slotId: RESEND_SLOT_ID,
        date: new Date(),
        termsAccepted: true,
      });
      await assert.rejects(bookingOtpService.resendCode(request.requestId), /wait/i);
    });
  } finally {
    await cleanSmokeData();
  }

  console.info(`[KUAS TEST SUMMARY] ${passed.length} passed, ${failed.length} failed`);
  if (failed.length) console.error("[KUAS TEST FAILURES]", JSON.stringify(failed));
  return { passed, failed };
}
