// backend/src/services/publicService.ts
import prisma from "../config/prisma";

export const getAvailableFields = async (date: string, time?: string) => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const now = new Date();

  // If user selects today → don't show past slots
  // If user selects future day → show full day
  const minTime =
    startOfDay.toDateString() === now.toDateString() ? now : startOfDay;

  const fields = await prisma.field.findMany({
    include: {
      slots: {
        where: {
          startTime: {
            gte: minTime, // future slots only
            lte: endOfDay,
          },
          userId: null, // not booked
        },
        orderBy: {
          startTime: "asc",
        },
      },
    },
  });

  const filteredFields = fields
    .map((field) => {
      const slots = field.slots.filter((slot) => {
        if (!time) return true;

        const slotDate = new Date(slot.startTime);
        const [hour, minute] = time.split(":").map(Number);

        return slotDate.getHours() === hour && slotDate.getMinutes() === minute;
      });

      return {
        ...field,
        slots,
      };
    })
    .filter((field) => field.slots.length > 0); // fields must have future slots

  return filteredFields;
};
