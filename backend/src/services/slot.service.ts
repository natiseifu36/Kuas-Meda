// backend/src/services/slot.service.ts
import prisma from "../config/prisma";
import { slotAtLocalHour, timeFieldHour, ethiopiaDateString } from "../utils/dateBounds";

export const generateSlotsForOwner = async (ownerId: string) => {
  const fields = await prisma.field.findMany({
    where: { ownerId, owner: { approval: "approved", first_login: false } },
  });
  if (!fields.length) return;

  const today = ethiopiaDateString(new Date());
  const [year, month, day] = today.split("-").map(Number);
  const utcMidnight = Date.UTC(year, month - 1, day);
  for (const field of fields) {
    for (let offset = 0; offset < 15; offset++) {
      const date = new Date(utcMidnight + offset * 86_400_000).toISOString().slice(0, 10);
      await generateSlotsForFieldOnDate(field, date);
    }
  }
};

/** Generate owner-configured duration slots for one field on one Ethiopia calendar day. */
export async function generateSlotsForFieldOnDate(
  field: {
    id: string;
    opening_time: Date;
    closing_time: Date;
    break_start: Date | null;
    break_end: Date | null;
    slotDurationMinutes?: number;
  },
  dateStr: string,
): Promise<number> {
  const openingHour = timeFieldHour(field.opening_time);
  const closingHour = timeFieldHour(field.closing_time);
  const breakStart = field.break_start ? timeFieldHour(field.break_start) : undefined;
  const breakEnd = field.break_end ? timeFieldHour(field.break_end) : undefined;

  const durationMinutes = field.slotDurationMinutes ?? 60;
  if (!Number.isInteger(durationMinutes) || ![15, 20, 30, 45, 60, 90, 120, 180, 240].includes(durationMinutes)) {
    throw new Error("Slot duration must be 15, 20, 30, 45, 60, 90, 120, 180, or 240 minutes.");
  }
  const slotData: { fieldId: string; startTime: Date; endTime: Date }[] = [];
  const openingMinute = openingHour * 60;
  const closingMinute = closingHour * 60;
  for (let minute = openingMinute; minute + durationMinutes <= closingMinute; minute += durationMinutes) {
    const hour = Math.floor(minute / 60);
    const minutePart = minute % 60;
    if (
      breakStart !== undefined &&
      breakEnd !== undefined &&
      (breakStart <= breakEnd
        ? minute < breakEnd * 60 && minute + durationMinutes > breakStart * 60
        : minute + durationMinutes > breakStart * 60 || minute < breakEnd * 60)
    ) continue;

    const { startTime } = slotAtLocalHour(dateStr, hour);
    startTime.setMinutes(minutePart, 0, 0);
    const endTime = new Date(startTime.getTime() + durationMinutes * 60_000);
    slotData.push({ fieldId: field.id, startTime, endTime });
  }

  if (!slotData.length) return 0;
  const result = await prisma.slot.createMany({ data: slotData, skipDuplicates: true });
  return result.count;
}
