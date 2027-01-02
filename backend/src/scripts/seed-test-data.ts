import bcrypt from "bcryptjs";
import prisma from "../config/prisma";
import { calculateBookingTotals } from "../services/booking-pricing";

const TEST_PASSWORD = "KuasMedaTest!2026";
const TEST_AGREEMENT_VERSION = "TEST-ONLY-2026-12-28";

export async function seedTestData() {
  const databaseUrl = process.env.DATABASE_URL || "";
  let databaseName = "";
  try {
    databaseName = new URL(databaseUrl).pathname.replace(/^\//, "");
  } catch {
    throw new Error("Test data seeding requires a valid DATABASE_URL.");
  }
  if (databaseName !== "kuas_meda_test") {
    throw new Error("Refusing to seed: test mode is restricted to the kuas_meda_test database.");
  }

  const password = await bcrypt.hash(TEST_PASSWORD, 10);
  const now = new Date();
  const admin = await prisma.user.upsert({
    where: { email: "admin.test@kuas-meda.test" },
    update: { full_name: "Test Admin", phone: "09123451001", password, role: "Admin", approval: "approved", first_login: false },
    create: { id: "test-admin-001", full_name: "Test Admin", email: "admin.test@kuas-meda.test", phone: "09123451001", password, role: "Admin", approval: "approved", first_login: false },
  });
  const agent = await prisma.user.upsert({
    where: { email: "agent.test@kuas-meda.test" },
    update: { full_name: "Test Agent", phone: "09123451002", password, role: "Agent", approval: "approved", first_login: false, agentLatitude: 9.03, agentLongitude: 38.74, agentAvailableForInspections: true },
    create: { id: "test-agent-001", full_name: "Test Agent", email: "agent.test@kuas-meda.test", phone: "09123451002", password, role: "Agent", approval: "approved", first_login: false, agentLatitude: 9.03, agentLongitude: 38.74, agentAvailableForInspections: true },
  });
  const approvedOwner = await prisma.user.upsert({
    where: { email: "owner.approved@kuas-meda.test" },
    update: { full_name: "Test Approved Owner", phone: "09123451003", password, role: "Owner", approval: "approved", first_login: false, onlineAgreementAcceptedAt: now, onlineAgreementVersion: TEST_AGREEMENT_VERSION, paperAgreementSignedAt: now, trainingCompletedAt: now, trainedEmployeeCount: 2, onboardingCompletedByAgentId: agent.id },
    create: { id: "test-owner-approved", full_name: "Test Approved Owner", email: "owner.approved@kuas-meda.test", phone: "09123451003", password, role: "Owner", approval: "approved", first_login: false, onlineAgreementAcceptedAt: now, onlineAgreementVersion: TEST_AGREEMENT_VERSION, paperAgreementSignedAt: now, trainingCompletedAt: now, trainedEmployeeCount: 2, onboardingCompletedByAgentId: agent.id },
  });
  const pendingOwner = await prisma.user.upsert({
    where: { email: "owner.pending@kuas-meda.test" },
    update: { full_name: "Test Pending Owner", phone: "09123451004", password, role: "Owner", approval: "pending", first_login: false, onlineAgreementAcceptedAt: now, onlineAgreementVersion: TEST_AGREEMENT_VERSION, paperAgreementSignedAt: null, trainingCompletedAt: null, trainedEmployeeCount: 0, onboardingCompletedByAgentId: null },
    create: { id: "test-owner-pending", full_name: "Test Pending Owner", email: "owner.pending@kuas-meda.test", phone: "09123451004", password, role: "Owner", approval: "pending", first_login: false, onlineAgreementAcceptedAt: now, onlineAgreementVersion: TEST_AGREEMENT_VERSION },
  });

  await prisma.ownerAgreementTemplate.upsert({
    where: { version: TEST_AGREEMENT_VERSION },
    update: { content: "TEST ONLY. This temporary text is not a legal agreement and is not approved for real owner onboarding.", isActive: true },
    create: { id: "test-agreement-001", version: TEST_AGREEMENT_VERSION, content: "TEST ONLY. This temporary text is not a legal agreement and is not approved for real owner onboarding.", isActive: true },
  });

  const approvedField = await prisma.field.upsert({
    where: { id: "test-field-approved" },
    update: { ownerId: approvedOwner.id, field_name: "Test Central Field", field_location: "Bole, Addis Ababa, Ethiopia", field_latitude: 9.03, field_longitude: 38.74, opening_time: new Date("1970-01-01T08:00:00.000Z"), closing_time: new Date("1970-01-01T22:00:00.000Z"), size: 7, price: 4000, slotDurationMinutes: 60, minBookingSlots: 1, maxBookingSlots: 2, hasFloodlights: true, hasShower: true, hasLockerRoom: true, capacity: 22, onboardingStatus: "APPROVED", assignedAgentId: agent.id },
    create: { id: "test-field-approved", ownerId: approvedOwner.id, field_name: "Test Central Field", field_location: "Bole, Addis Ababa, Ethiopia", field_latitude: 9.03, field_longitude: 38.74, opening_time: new Date("1970-01-01T08:00:00.000Z"), closing_time: new Date("1970-01-01T22:00:00.000Z"), size: 7, price: 4000, slotDurationMinutes: 60, minBookingSlots: 1, maxBookingSlots: 2, hasFloodlights: true, hasShower: true, hasLockerRoom: true, capacity: 22, onboardingStatus: "APPROVED", assignedAgentId: agent.id },
  });
  const pendingField = await prisma.field.upsert({
    where: { id: "test-field-pending" },
    update: { ownerId: pendingOwner.id, field_name: "Test Pending Field", field_location: "Megenagna, Addis Ababa, Ethiopia", field_latitude: 9.02, field_longitude: 38.79, opening_time: new Date("1970-01-01T08:00:00.000Z"), closing_time: new Date("1970-01-01T18:00:00.000Z"), size: 5, price: 3500, slotDurationMinutes: 45, minBookingSlots: 1, maxBookingSlots: 3, hasFloodlights: false, hasShower: false, hasLockerRoom: false, capacity: 14, onboardingStatus: "PENDING_INSPECTION", assignedAgentId: agent.id },
    create: { id: "test-field-pending", ownerId: pendingOwner.id, field_name: "Test Pending Field", field_location: "Megenagna, Addis Ababa, Ethiopia", field_latitude: 9.02, field_longitude: 38.79, opening_time: new Date("1970-01-01T08:00:00.000Z"), closing_time: new Date("1970-01-01T18:00:00.000Z"), size: 5, price: 3500, slotDurationMinutes: 45, minBookingSlots: 1, maxBookingSlots: 3, hasFloodlights: false, hasShower: false, hasLockerRoom: false, capacity: 14, onboardingStatus: "PENDING_INSPECTION", assignedAgentId: agent.id },
  });

  const tomorrow = new Date();
  tomorrow.setUTCHours(0, 0, 0, 0);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const slotAt = (hour: number, minute = 0) => new Date(tomorrow.getTime() + hour * 60 * 60 * 1000 + minute * 60 * 1000);
  const slotSpecs = [
    { id: "test-slot-booked", fieldId: approvedField.id, startTime: slotAt(9), endTime: slotAt(10) },
    { id: "test-slot-normal-1", fieldId: approvedField.id, startTime: slotAt(10), endTime: slotAt(11) },
    { id: "test-slot-normal-2", fieldId: approvedField.id, startTime: slotAt(11), endTime: slotAt(12) },
    { id: "test-slot-opponents", fieldId: approvedField.id, startTime: slotAt(13), endTime: slotAt(14) },
    { id: "test-slot-opponents-2", fieldId: approvedField.id, startTime: slotAt(14), endTime: slotAt(15) },
    { id: "test-slot-smoke-normal-1", fieldId: approvedField.id, startTime: slotAt(18), endTime: slotAt(19) },
    { id: "test-slot-smoke-normal-2", fieldId: approvedField.id, startTime: slotAt(19), endTime: slotAt(20) },
    { id: "test-slot-smoke-opponents", fieldId: approvedField.id, startTime: slotAt(20), endTime: slotAt(21) },
    { id: "test-slot-smoke-resend", fieldId: approvedField.id, startTime: slotAt(21), endTime: slotAt(22) },
    { id: "test-slot-pending", fieldId: pendingField.id, startTime: slotAt(10), endTime: slotAt(10, 45) },
  ];
  for (const slot of slotSpecs) {
    await prisma.slot.upsert({ where: { id: slot.id }, update: { fieldId: slot.fieldId, startTime: slot.startTime, endTime: slot.endTime, userId: null }, create: slot });
  }

  const totals = calculateBookingTotals(4000, 60, 1);
  const booking = await prisma.booking.upsert({
    where: { id: "test-booking-confirmed" },
    update: { fieldId: approvedField.id, slotId: "test-slot-booked", userId: null, customerFullName: "Test Customer", customerEmail: "customer.test@kuas-meda.test", customerPhone: "09123451005", totalPrice: totals.total, termsAccepted: true, emailVerifiedAt: now, status: "confirmed", date: slotAt(9), needsOpponents: false },
    create: { id: "test-booking-confirmed", fieldId: approvedField.id, slotId: "test-slot-booked", customerFullName: "Test Customer", customerEmail: "customer.test@kuas-meda.test", customerPhone: "09123451005", totalPrice: totals.total, termsAccepted: true, emailVerifiedAt: now, status: "confirmed", date: slotAt(9), needsOpponents: false, slots: { create: [{ slotId: "test-slot-booked" }] } },
  });
  await prisma.slot.update({ where: { id: "test-slot-booked" }, data: { userId: booking.id } });
  await prisma.payment.upsert({
    where: { id: "test-payment-confirmed" },
    update: { bookingId: booking.id, fieldId: approvedField.id, amount: totals.amount, vat: totals.vat, serviceCharge: totals.serviceCharge, total: totals.total, status: "CONFIRMED" },
    create: { id: "test-payment-confirmed", bookingId: booking.id, fieldId: approvedField.id, amount: totals.amount, vat: totals.vat, serviceCharge: totals.serviceCharge, total: totals.total, status: "CONFIRMED" },
  });
  await prisma.issue.upsert({
    where: { id: "test-issue-open" },
    update: { title: "Test booking issue", description: "Synthetic test issue only.", status: "OPEN", fieldId: approvedField.id, slotId: "test-slot-booked", reporterEmail: "customer.test@kuas-meda.test", reporterPhone: "09123451005", category: "booking", agentId: null },
    create: { id: "test-issue-open", title: "Test booking issue", description: "Synthetic test issue only.", status: "OPEN", fieldId: approvedField.id, slotId: "test-slot-booked", reporterEmail: "customer.test@kuas-meda.test", reporterPhone: "09123451005", category: "booking" },
  });

  console.info("Kuas-Meda test data seeded for admin, agent, owner, fields, slots, booking, payment, and issue.");
}
