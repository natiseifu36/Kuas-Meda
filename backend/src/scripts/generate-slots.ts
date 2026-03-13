// backend/src/scripts/generate-slots.ts
import prisma from "../config/prisma";

async function generateSlotsForDate(date: Date) {
  const fields = await prisma.field.findMany({
    select: {
      id: true,
      opening_time: true,
      closing_time: true,
      break_start: true,
      break_end: true,
    },
  });

  for (const field of fields) {
    const openingHour = field.opening_time.getUTCHours();
    const closingHour = field.closing_time.getUTCHours();
    const breakStart = field.break_start?.getUTCHours();
    const breakEnd = field.break_end?.getUTCHours();

    for (let hour = openingHour; hour < closingHour; hour++) {
      // Skip break hours
      if (breakStart && breakEnd && hour >= breakStart && hour < breakEnd) {
        continue;
      }

      const startTime = new Date(date);
      startTime.setUTCHours(hour, 0, 0, 0);

      const endTime = new Date(startTime);
      endTime.setUTCHours(hour + 1, 0, 0, 0);

      // Check if slot already exists
      const existing = await prisma.slot.findUnique({
        where: {
          fieldId_startTime_endTime: {
            fieldId: field.id,
            startTime,
            endTime,
          },
        },
      });

      if (!existing) {
        await prisma.slot.create({
          data: {
            fieldId: field.id,
            startTime,
            endTime,
          },
        });
      }
    }
  }
}

async function main() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  console.log("Generating slots for today:", today.toISOString());

  await generateSlotsForDate(today);

  console.log("Slots generated successfully");
}

main().catch(console.error);
