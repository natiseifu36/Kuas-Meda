// backend/src/services/slot.service.ts
import prisma from "../config/prisma";
import { addDays } from "date-fns";
import { isWithinRange } from "../config/number_to_hour";
import { slotAtLocalHour, timeFieldHour } from "../utils/dateBounds";

export const generateSlotsForOwner = async (ownerId: string) => {
  const fields = await prisma.field.findMany({
    where: {
      ownerId,
      owner: {
        approval: "approved",
        first_login: false,
      },
    },
  });

  if (!fields.length) return;

  const today = new Date();
  const slotData: any[] = [];

  for (const field of fields) {
    const openHour = field.opening_time.getUTCHours();
    const closeHour = field.closing_time.getUTCHours();

    const breakStart = field.break_start?.getUTCHours();
    const breakEnd = field.break_end?.getUTCHours();

    for (let i = 0; i < 15; i++) {
      const date = addDays(today, i);

      for (let hour = openHour; hour < closeHour; hour++) {
        const openCheck = isWithinRange(openHour, closeHour, hour);

        if (!openCheck) continue;

        if (
          breakStart !== undefined &&
          breakEnd !== undefined &&
          isWithinRange(breakStart, breakEnd, hour)
        ) {
          continue;
        }

        const start = new Date(date);
        start.setUTCHours(hour, 0, 0, 0);

        const end = new Date(start);
        end.setUTCHours(hour + 1);

        slotData.push({
          fieldId: field.id,
          startTime: start,
          endTime: end,
        });
      }
    }
  }

  if (slotData.length > 0) {
    await prisma.slot.createMany({
      data: slotData,
      skipDuplicates: true,
    });
  }
};

/** Generate hourly slots for one field on a single calendar day (if missing). */
export async function generateSlotsForFieldOnDate(
  field: {
    id: string;
    opening_time: Date;
    closing_time: Date;
    break_start: Date | null;
    break_end: Date | null;
  },
  dateStr: string,
) {
  const openingHour = timeFieldHour(field.opening_time);
  const closingHour = timeFieldHour(field.closing_time);
  const breakStart = field.break_start
    ? timeFieldHour(field.break_start)
    : undefined;
  const breakEnd = field.break_end ? timeFieldHour(field.break_end) : undefined;

  const slotData: {
    fieldId: string;
    startTime: Date;
    endTime: Date;
  }[] = [];

  for (let hour = openingHour; hour < closingHour; hour++) {
    if (
      breakStart !== undefined &&
      breakEnd !== undefined &&
      hour >= breakStart &&
      hour < breakEnd
    ) {
      continue;
    }

    const { startTime, endTime } = slotAtLocalHour(dateStr, hour);

    slotData.push({
      fieldId: field.id,
      startTime,
      endTime,
    });
  }

  if (slotData.length > 0) {
    await prisma.slot.createMany({
      data: slotData,
      skipDuplicates: true,
    });
  }
}
