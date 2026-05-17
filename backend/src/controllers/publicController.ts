// backend/src/controllers/publicController.ts

import { Request, Response } from "express";
import { getAvailableFields } from "../services/publicService";
import prisma from "../config/prisma";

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

  const startOfDay = new Date(date as string);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date as string);
  endOfDay.setHours(23, 59, 59, 999);
  const now = new Date();
  const minTime =
    startOfDay.toDateString() === now.toDateString() ? now : startOfDay;

  const slots = await prisma.slot.findMany({
    where: {
      fieldId: fieldId as string,
      startTime: { gte: minTime, lte: endOfDay },
    },
    orderBy: { startTime: "asc" },
  });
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