// backend/src/services/publicService.ts
import prisma from "../config/prisma";
import { expireStaleReservations } from "./booking.service";
import { generateSlotsForFieldOnDate } from "./slot.service";
import { getDayBounds, ethiopiaHour } from "../utils/dateBounds";
import { createFieldSlug, normalizeFieldSlug } from "../utils/fieldSlug";

type BookingStatus = { id: string; needsOpponents: boolean; status: string };
type SlotRow = {
  userId: string | null;
  startTime: Date;
  slotLocks?: { id: string }[];
  bookings?: BookingStatus[];
  bookingSlots?: { booking: BookingStatus }[];
};

function classifySlot(slot: SlotRow, now: Date) {
  const linked = [...(slot.bookings ?? []), ...(slot.bookingSlots ?? []).map(link => link.booking)]
    .filter((booking, index, all) => all.findIndex(item => item.id === booking.id) === index);
  const active = linked.filter(booking => ["pending", "confirmed"].includes(booking.status));
  const joinable = (slot.slotLocks?.length ?? 0) === 0 &&
    active.length === 1 && active[0].status === "confirmed" && active[0].needsOpponents;
  if (joinable) return "available";
  if (slot.userId || (slot.slotLocks?.length ?? 0) > 0 || active.length > 0) return "booked";
  if (slot.startTime.getTime() < now.getTime() + 60 * 60 * 1000) return "missed";
  return "available";
}

function countAvailableSlots(slots: SlotRow[], now: Date, time?: string): number {
  let available = slots.filter((slot) => classifySlot(slot, now) === "available");
  if (time) {
    const hour = Number(time.split(":")[0]);
    if (Number.isInteger(hour) && hour >= 0 && hour <= 23) {
      available = available.filter((slot) => ethiopiaHour(slot.startTime) === hour);
    }
  }
  return available.length;
}

export const getAvailableFields = async (date: string, time?: string, fieldId?: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Date must use YYYY-MM-DD format.");
  }
  await expireStaleReservations();
  const { startOfDay, endOfDay } = getDayBounds(date);
  const now = new Date();

  const fields = await prisma.field.findMany({
    where: { ...(fieldId ? { id: fieldId } : {}), onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved", first_login: false } },
    select: {
      id: true,
      field_name: true,
      field_location: true,
      hasShower: true,
      hasLockerRoom: true,
      price: true,
      opening_time: true,
      closing_time: true,
      break_start: true,
      break_end: true,
      slotDurationMinutes: true,
      minBookingSlots: true,
      maxBookingSlots: true,
    },
  });

  const slugSourceFields = fieldId
    ? await prisma.field.findMany({
        where: { onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved", first_login: false } },
        select: { id: true, field_name: true },
      })
    : fields;
  const slugCounts = new Map<string, number>();
  slugSourceFields.forEach((field) => {
    const base = normalizeFieldSlug(field.field_name);
    slugCounts.set(base, (slugCounts.get(base) ?? 0) + 1);
  });
  const results = [];
  for (const field of fields) {
    let daySlots = await prisma.slot.findMany({
      where: {
        fieldId: field.id,
        startTime: { gte: startOfDay, lte: endOfDay },
      },
      select: {
        userId: true, startTime: true,
        slotLocks: { where: { lockedUntil: { gt: now } }, select: { id: true } },
        bookings: { select: { id: true, needsOpponents: true, status: true } },
        bookingSlots: { select: { booking: { select: { id: true, needsOpponents: true, status: true } } } },
      },
    });

    if (daySlots.length === 0) {
      await generateSlotsForFieldOnDate(field, date);
      daySlots = await prisma.slot.findMany({
        where: {
          fieldId: field.id,
          startTime: { gte: startOfDay, lte: endOfDay },
        },
        select: {
        userId: true, startTime: true,
        slotLocks: { where: { lockedUntil: { gt: now } }, select: { id: true } },
        bookings: { select: { id: true, needsOpponents: true, status: true } },
        bookingSlots: { select: { booking: { select: { id: true, needsOpponents: true, status: true } } } },
      },
      });
    }

    const slotsCount = countAvailableSlots(daySlots, now, time);
    if (slotsCount > 0 || fieldId === field.id) {
      results.push({
        id: field.id,
        fieldSlug: createFieldSlug(field.field_name, field.id, (slugCounts.get(normalizeFieldSlug(field.field_name)) ?? 0) > 1),
        field_name: field.field_name,
        field_location: field.field_location,
        hasShower: field.hasShower,
        hasLockerRoom: field.hasLockerRoom,
        slotsCount,
        price: Number(field.price ?? 0),
        slotDurationMinutes: field.slotDurationMinutes,
        minBookingSlots: field.minBookingSlots,
        maxBookingSlots: field.maxBookingSlots,
      });
    }
  }
  return results;
};
