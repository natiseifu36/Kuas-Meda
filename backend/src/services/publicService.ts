// backend/src/services/publicService.ts
import prisma from "../config/prisma";

export const getAvailableFields = async (date: string, time?: string) => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const now = new Date();
  const minTime =
    startOfDay.toDateString() === now.toDateString() ? now : startOfDay;

  // Fetch fields
  const fields = await prisma.field.findMany({
    include: {
      // Count only available slots
      slots: {
        where: {
          startTime: {
            gte: minTime,
            lte: endOfDay,
          },
          userId: null,
        },
      },
      payments: {
        where: {
          booking: {
            date: {
              gte: startOfDay,
              lte: endOfDay,
            },
          },
        },
        select: {
          total: true,
        },
        take: 1, // just need price of a typical slot
      },
    },
  });

  return fields
    .map((field) => ({
      id: field.id,
      field_name: field.field_name,
      field_location: field.field_location,
      slotsCount: field.slots.length,
      // Always expose the configured field price for public listing/review.
      price: Number(field.price ?? 0),
    }))
    .filter((field) => field.slotsCount > 0);
};
