// backend/src/services/register.service.ts
import prisma from "../config/prisma";
import { Prisma, UserRole } from "@prisma/client";
import { numberToHour } from "../config/number_to_hour";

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
  for (const field of fields) {
    if (!field.field_name?.trim() || !field.field_location?.trim() ||
        !Number.isInteger(field.opening_time) || field.opening_time < 0 || field.opening_time > 23 ||
        !Number.isInteger(field.closing_time) || field.closing_time < 0 || field.closing_time > 23 ||
        field.closing_time <= field.opening_time || !Number.isInteger(field.size) || field.size < 1 ||
        !Number.isInteger(field.capacity) || field.capacity < 1 || typeof field.hasFloodlights !== "boolean" ||
        typeof field.hasShower !== "boolean" || typeof field.hasLockerRoom !== "boolean" ||
        ((field.field_latitude == null) !== (field.field_longitude == null)) ||
        (field.field_latitude != null && (field.field_latitude < -90 || field.field_latitude > 90)) ||
        (field.field_longitude != null && (field.field_longitude < -180 || field.field_longitude > 180)) ||
        !Number.isInteger(field.slotDurationMinutes ?? 60) || (field.slotDurationMinutes ?? 60) < 15 || (field.slotDurationMinutes ?? 60) > 180 ||
        !Number.isInteger(field.minBookingSlots ?? 1) || (field.minBookingSlots ?? 1) < 1 ||
        !Number.isInteger(field.maxBookingSlots ?? 4) || (field.maxBookingSlots ?? 4) < (field.minBookingSlots ?? 1) ||
        !Number.isInteger(field.price) || field.price <= 0) {
      throw new Error("Each field must include valid facility details, capacity, floodlight status, working hours, and price.");
    }
  }

  const agents = await prisma.user.findMany({
    where: { role: UserRole.Agent, approval: "approved", agentLatitude: { not: null }, agentLongitude: { not: null } },
    select: { id: true, agentLatitude: true, agentLongitude: true },
  });
  const nearestAgentId = (latitude?: number | null, longitude?: number | null) => {
    if (latitude == null || longitude == null || !agents.length) return null;
    const radians = (value: number) => value * Math.PI / 180;
    const distance = (agent: typeof agents[number]) => {
      if (agent.agentLatitude == null || agent.agentLongitude == null) return Number.POSITIVE_INFINITY;
      const dLat = radians(agent.agentLatitude - latitude);
      const dLon = radians(agent.agentLongitude - longitude);
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(latitude)) * Math.cos(radians(agent.agentLatitude)) * Math.sin(dLon / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };
    return [...agents].sort((a, b) => distance(a) - distance(b))[0]?.id ?? null;
  };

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
