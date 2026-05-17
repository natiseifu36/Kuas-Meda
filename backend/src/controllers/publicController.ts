// backend/src/controllers/publicController.ts

import { Request, Response } from "express";
import { getAvailableFields } from "../services/publicService";
import prisma from "../config/prisma";
import { generateSlotsForFieldOnDate } from "../services/slot.service";
import { getDayBounds } from "../utils/dateBounds";

/**
 * GET /api/public/available-fields
 * Query params:
 *  - date (required)
 *  - time (optional)
 */
export const availableFields = async (req: Request, res: Response) => {
  const { date, time } = req.query;

  if (!date) {
    return res.status(400).json({ message: "Date is required" });
  }

  const fields = await getAvailableFields(date as string, time as string | undefined);
  res.json(fields);
};

/**
 * GET /api/public/available-slots
 * Query params:
 *  - fieldId
 *  - date
 */
export const availableSlots = async (req: Request, res: Response) => {
  const { fieldId, date } = req.query;

  if (!fieldId || !date) {
    return res.status(400).json({ message: "fieldId and date are required" });
  }

  const dateStr = date as string;
  const { startOfDay, endOfDay } = getDayBounds(dateStr);
  const now = new Date();

  let slots = await prisma.slot.findMany({
    where: {
      fieldId: fieldId as string,
      startTime: { gte: startOfDay, lte: endOfDay },
    },
    orderBy: { startTime: "asc" },
  });

  // If no slots exist for this day, generate them once for this field.
  if (slots.length === 0) {
    const field = await prisma.field.findUnique({
      where: { id: fieldId as string },
    });
    if (field) {
      await generateSlotsForFieldOnDate(field, dateStr);
      slots = await prisma.slot.findMany({
        where: {
          fieldId: fieldId as string,
          startTime: { gte: startOfDay, lte: endOfDay },
        },
        orderBy: { startTime: "asc" },
      });
    }
  }

  const result = slots.map((slot) => ({
    id: slot.id,
    startTime: slot.startTime,
    endTime: slot.endTime,
    userId: slot.userId,
    isBooked: !!slot.userId,
    isMissed: slot.startTime < now && !slot.userId,
  }));

  res.json(result);
};