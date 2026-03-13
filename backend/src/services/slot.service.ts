// backend/src/services/slot.service.ts
import prisma from "../config/prisma";
import { addDays } from "date-fns";
import { isWithinRange } from "../config/number_to_hour";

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
