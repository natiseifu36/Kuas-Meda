import { Request, Response } from "express";
import prisma from "../config/prisma";
import { addDays } from "date-fns";
import { isWithinRange } from "../config/number_to_hour";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";

function canManageField(req: AuthenticatedRequest, ownerId: string) {
  return req.user?.role === "Admin" || req.user?.id === ownerId;
}

export const getSlotsByDate = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const date = String(req.query.date || "");
    const fieldId = String(req.query.fieldId || "");
    if (!date || !fieldId) {
      return res.status(400).json({ message: "date and fieldId are required." });
    }
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Date must use YYYY-MM-DD format." });
    }
    const field = await prisma.field.findUnique({ where: { id: fieldId }, select: { ownerId: true } });
    if (!field) return res.status(404).json({ message: "Field not found." });
    if (!canManageField(authReq, field.ownerId)) {
      return res.status(403).json({ message: "You cannot view slots for this field." });
    }

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);
    const slots = await prisma.slot.findMany({
      where: { fieldId, startTime: { gte: startOfDay, lt: endOfDay } },
      orderBy: { startTime: "asc" },
    });
    return res.json(slots);
  } catch (error) {
    console.error("Slot fetch error:", error);
    return res.status(500).json({ message: "Error fetching slots." });
  }
};

export const generateSlotsForField = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const { fieldId, date: dateStr } = req.body;
    if (!fieldId) return res.status(400).json({ message: "fieldId is required." });

    const field = await prisma.field.findUnique({
      where: { id: fieldId },
      select: {
        id: true,
        ownerId: true,
        opening_time: true,
        closing_time: true,
        break_start: true,
        break_end: true,
      },
    });
    if (!field) return res.status(404).json({ message: "Field not found." });
    if (!canManageField(authReq, field.ownerId)) {
      return res.status(403).json({ message: "You cannot generate slots for this field." });
    }

    const openHour = field.opening_time.getUTCHours();
    const closeHour = field.closing_time.getUTCHours();
    const breakStart = field.break_start?.getUTCHours();
    const breakEnd = field.break_end?.getUTCHours();
    const dates: Date[] = [];

    if (dateStr) {
      if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(String(dateStr))) {
        return res.status(400).json({ message: "Date must use YYYY-MM-DD format." });
      }
      dates.push(new Date(dateStr));
    } else {
      const today = new Date();
      for (let i = 0; i < 15; i++) dates.push(addDays(today, i));
    }

    const slotData: { fieldId: string; startTime: Date; endTime: Date }[] = [];
    for (const date of dates) {
      for (let hour = openHour; hour < closeHour; hour++) {
        if (!isWithinRange(openHour, closeHour, hour)) continue;
        if (breakStart !== undefined && breakEnd !== undefined &&
            isWithinRange(breakStart, breakEnd, hour)) continue;

        const startTime = new Date(date);
        startTime.setUTCHours(hour, 0, 0, 0);
        const endTime = new Date(startTime);
        endTime.setUTCHours(hour + 1, 0, 0, 0);
        slotData.push({ fieldId: field.id, startTime, endTime });
      }
    }

    const result = slotData.length
      ? await prisma.slot.createMany({ data: slotData, skipDuplicates: true })
      : { count: 0 };
    return res.json({ message: "Slots generated successfully.", count: result.count });
  } catch (error) {
    console.error("Slot generation error:", error);
    return res.status(500).json({ message: "Error generating slots." });
  }
};
