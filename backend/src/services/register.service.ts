// backend/src/services/register.service.ts
import prisma from "../config/prisma";
import { Prisma, UserRole } from "@prisma/client";
import { numberToHour } from "../config/number_to_hour";
const { findNearestAgentId } = require("../services/agent-assignment.rules.cjs");

export interface RegisterRequest {
  full_name: string;
  email: string;
  phone: string;
  additional_phone?: string | null;
  role: UserRole;
  referredByAgentId?: string;
  agreementVersion: string;
  agreementAccepted: boolean;
  fields?: Array<{
    field_name: string;
    field_location: string;
    field_latitude?: number | null;
    field_longitude?: number | null;
    opening_time: number;
    closing_time: number;
    break_start?: number | null;
    break_end?: number | null;
    size: number;
    capacity: number;
    hasFloodlights: boolean;
    hasShower: boolean;
    hasLockerRoom: boolean;
    slotDurationMinutes?: number;
    minBookingSlots?: number;
    maxBookingSlots?: number;
    price: number;
  }>;
}

/**
 * Create a new user with their fields in a transaction
 */
export async function createUserWithFields(data: RegisterRequest) {
  const { full_name, email, phone, additional_phone, fields = [], referredByAgentId, agreementVersion, agreementAccepted } = data;
  if (agreementAccepted !== true || !agreementVersion) {
    throw new Error("You must read and accept the current owner agreement before registering.");
  }
  const activeAgreement = await prisma.ownerAgreementTemplate.findFirst({ where: { isActive: true }, orderBy: { approvedAt: "desc" } });
  if (!activeAgreement || activeAgreement.version !== agreementVersion) {
    throw new Error("The owner agreement has changed. Refresh the page and accept the current version.");
  }

  if (!full_name?.trim() || !email?.trim() || !phone || fields.length === 0) {
    throw new Error("Owner name, email, phone, and at least one field are required.");
  }
  for (const [index, field] of fields.entries()) {
    const label = field.field_name?.trim() || `Field ${index + 1}`;
    const errors: string[] = [];
    if (!field.field_name?.trim()) errors.push("field name");
    if (!field.field_location?.trim()) errors.push("field location");
    if (!Number.isInteger(field.opening_time) || field.opening_time < 0 || field.opening_time > 23) errors.push("opening hour");
    if (!Number.isInteger(field.closing_time) || field.closing_time < 0 || field.closing_time > 23 || !Number.isInteger(field.opening_time) || field.closing_time <= field.opening_time) errors.push("closing hour / working-hours range");
    if (!Number.isInteger(field.size) || field.size < 1 || field.size > 22) errors.push("field size (1–22 players)");
    if (!Number.isInteger(field.capacity) || field.capacity < 1 || field.capacity > 1000) errors.push("maximum capacity (1–1000 persons)");
    if (typeof field.hasFloodlights !== "boolean") errors.push("working floodlights (Yes/No)");
    if (typeof field.hasShower !== "boolean") errors.push("shower facilities (Yes/No)");
    if (typeof field.hasLockerRoom !== "boolean") errors.push("locker room (Yes/No)");
    if ((field.field_latitude == null) !== (field.field_longitude == null)) errors.push("both field coordinates or neither");
    if (field.field_latitude != null && (!Number.isFinite(field.field_latitude) || field.field_latitude < -90 || field.field_latitude > 90)) errors.push("valid latitude");
    if (field.field_longitude != null && (!Number.isFinite(field.field_longitude) || field.field_longitude < -180 || field.field_longitude > 180)) errors.push("valid longitude");
    if ((field.break_start == null) !== (field.break_end == null)) errors.push("both break start and break end, or neither");
    if (field.break_start != null && (!Number.isInteger(field.break_start) || field.break_start < field.opening_time || field.break_start >= field.closing_time)) errors.push("break start within working hours");
    if (field.break_end != null && (!Number.isInteger(field.break_end) || field.break_end <= (field.break_start ?? field.opening_time) || field.break_end > field.closing_time)) errors.push("break end after break start and within working hours");
    if (!Number.isInteger(field.slotDurationMinutes ?? 60) || ![15, 20, 30, 45, 60, 90, 120, 180].includes(field.slotDurationMinutes ?? 60)) errors.push("valid slot division");
    if (!Number.isInteger(field.minBookingSlots ?? 1) || (field.minBookingSlots ?? 1) < 1) errors.push("minimum consecutive slots");
    if (!Number.isInteger(field.maxBookingSlots ?? 4) || (field.maxBookingSlots ?? 4) < (field.minBookingSlots ?? 1)) errors.push("maximum consecutive slots");
    if (!Number.isInteger(field.price) || field.price <= 0) errors.push("positive whole-number hourly price");
    if (errors.length) throw new Error(`${label}: please provide ${errors.join(", ")}.`);
  }

  const agents = await prisma.user.findMany({
    where: { role: UserRole.Agent, approval: "approved", agentAvailableForInspections: true, agentLatitude: { not: null }, agentLongitude: { not: null } },
    select: { id: true, agentLatitude: true, agentLongitude: true },
  });
  const nearestAgentId = (latitude?: number | null, longitude?: number | null) =>
    findNearestAgentId(latitude, longitude, agents);

  if (referredByAgentId) {
    const agent = await prisma.user.findFirst({ where: { id: referredByAgentId, role: UserRole.Agent }, select: { id: true } });
    if (!agent) throw new Error("The registering agent account is invalid.");
  }

  const user = await prisma.user.create({
    data: {
      full_name,
      email,
      phone: String(phone),
      role: UserRole.Owner,
      onlineAgreementAcceptedAt: new Date(),
      onlineAgreementVersion: activeAgreement.version,
      referredByAgentId: referredByAgentId ?? null,
      additional_phone:
        additional_phone === "" || additional_phone == null
          ? null
          : String(additional_phone),
      fields: fields.length
        ? {
            create: fields.map((field) => ({
              field_name: field.field_name,
              field_location: field.field_location,
              field_latitude: field.field_latitude ?? null,
              field_longitude: field.field_longitude ?? null,
              opening_time: numberToHour(field.opening_time),
              closing_time: numberToHour(field.closing_time),
              break_start:
                field.break_start != null
                  ? numberToHour(field.break_start)
                  : null,
              break_end:
                field.break_end != null ? numberToHour(field.break_end) : null,
              size: field.size,
              capacity: field.capacity,
              hasFloodlights: field.hasFloodlights,
              hasShower: field.hasShower,
              hasLockerRoom: field.hasLockerRoom,
              slotDurationMinutes: field.slotDurationMinutes ?? 60,
              minBookingSlots: field.minBookingSlots ?? 1,
              maxBookingSlots: field.maxBookingSlots ?? 4,
              assignedAgentId: nearestAgentId(field.field_latitude, field.field_longitude),
              onboardingStatus: nearestAgentId(field.field_latitude, field.field_longitude) ? "INSPECTION_IN_PROGRESS" : "PENDING_INSPECTION",
              price: field.price,
            })),
          }
        : undefined,
    },
    include: {
      fields: true,
    },
  });

  return user;
}

/**
 * Check if error is a Prisma unique constraint violation
 */
export function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}
