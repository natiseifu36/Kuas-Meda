// backend/src/services/publicService.ts
import prisma from "../config/prisma";
import { generateSlotsForFieldOnDate } from "./slot.service";
import { getDayBounds } from "../utils/dateBounds";

type SlotRow = { userId: string | null; startTime: Date };

function classifySlot(slot: SlotRow, now: Date) {
  if (slot.userId) return "booked";
  if (slot.startTime < now) return "missed";
  return "available";
}

function countAvailableSlots(
  slots: SlotRow[],
  now: Date,
  time?: string,
): number {
  let available = slots.filter((s) => classifySlot(s, now) === "available");

  if (time) {
    const hour = parseInt(time.split(":")[0], 10);
    if (!Number.isNaN(hour)) {
      available = available.filter((s) => s.startTime.getHours() === hour);
    }
  }

  return available.length;
}

export const getAvailableFields = async (date: string, time?: string) => {
  const { startOfDay, endOfDay } = getDayBounds(date);
  const now = new Date();

  const fields = await prisma.field.findMany({
    select: {
      id: true,
      field_name: true,
      field_location: true,
      price: true,
      opening_time: true,
      closing_time: true,
      break_start: true,
      break_end: true,
    },
  });

  const results: {
    id: string;
    field_name: string;
    field_location: string;
    slotsCount: number;
    price: number;
  }[] = [];

  for (const field of fields) {
    let daySlots = await prisma.slot.findMany({
      where: {
        fieldId: field.id,
        startTime: { gte: startOfDay, lte: endOfDay },
      },
      select: { userId: true, startTime: true },
    });

    // No slots for this date → generate once, then re-check.
    if (daySlots.length === 0) {
      await generateSlotsForFieldOnDate(field, date);
      daySlots = await prisma.slot.findMany({
        where: {
          fieldId: field.id,
          startTime: { gte: startOfDay, lte: endOfDay },
        },
        select: { userId: true, startTime: true },
      });
    }

    const availableCount = countAvailableSlots(daySlots, now, time);

    // Slots exist but all booked/missed → hide field, do not regenerate.
    if (availableCount === 0) {
      continue;
    }

    results.push({
      id: field.id,
      field_name: field.field_name,
      field_location: field.field_location,
      slotsCount: availableCount,
      price: Number(field.price ?? 0),
    });
  }

  return results;
};
