import { Request, Response } from "express";
import prisma from "../config/prisma";
import { addDays } from "date-fns";
import { isWithinRange } from "../config/number_to_hour";

export const getSlotsByDate = async (req: Request, res: Response) => {
  try {
    const date = req.query.date as string;
    const fieldId = req.query.fieldId as string;

    if (!date || !fieldId) {
      return res.status(400).json({ message: "date and fieldId are required" });
    }

    const startOfDay = new Date(date);
    const endOfDay = new Date(date);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const slots = await prisma.slot.findMany({
      where: {
        fieldId,
        startTime: { gte: startOfDay, lt: endOfDay },
      },
      orderBy: { startTime: "asc" },
    });

    res.json(slots);
  } catch (error) {
    console.error("Slot fetch error:", error);
    res.status(500).json({ message: "Error fetching slots" });
  }
};

export const generateSlotsForField = async (req: Request, res: Response) => {
  try {
    const { fieldId, date: dateStr } = req.body;

    if (!fieldId) {
      return res.status(400).json({ message: "fieldId is required" });
    }

    const field = await prisma.field.findUnique({
      where: { id: fieldId },
      select: {
        id: true,
        opening_time: true,
        closing_time: true,
        break_start: true,
        break_end: true,
      },
    });

    if (!field) {
      return res.status(404).json({ message: "Field not found" });
    }

    const openHour = field.opening_time.getUTCHours();
    const closeHour = field.closing_time.getUTCHours();
    const breakStart = field.break_start?.getUTCHours();
    const breakEnd = field.break_end?.getUTCHours();

    // If a specific date is provided, generate for that date only
    // Otherwise generate for the next 15 days
    const generateDates: Date[] = [];

    if (dateStr) {
      // Generate for the specific date only
      const date = new Date(dateStr);
      generateDates.push(date);
    } else {
      // Generate for next 15 days
      const today = new Date();
      for (let i = 0; i < 15; i++) {
        generateDates.push(addDays(today, i));
      }
    }

    const slotData: any[] = [];

    for (const date of generateDates) {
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
        end.setUTCHours(hour + 1, 0, 0, 0);

        slotData.push({
          fieldId: field.id,
          startTime: start,
          endTime: end,
        });
      }
    }

    if (slotData.length > 0) {
      const result = await prisma.slot.createMany({
        data: slotData,
        skipDuplicates: true,
      });
      console.log(`Created ${result.count} slots for field ${fieldId}`);
    }

    res.json({
      message: "Slots generated successfully",
      count: slotData.length,
    });
  } catch (error) {
    console.error("Slot generation error:", error);
    res.status(500).json({ message: "Error generating slots" });
  }
};
