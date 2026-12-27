import { Request, Response } from "express";
import prisma from "../config/prisma";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { getDayBounds, ethiopiaDateString } from "../utils/dateBounds";
import { generateSlotsForFieldOnDate } from "../services/slot.service";

function canManageField(req: AuthenticatedRequest, ownerId: string) {
  return req.user?.role === "Admin" || req.user?.id === ownerId;
}

export const getSlotsByDate = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const date = String(req.query.date || "");
    const fieldId = String(req.query.fieldId || "");
    if (!date || !fieldId) return res.status(400).json({ message: "date and fieldId are required." });
    const { startOfDay, endOfDay } = getDayBounds(date);
    const field = await prisma.field.findUnique({ where: { id: fieldId }, select: { ownerId: true } });
    if (!field) return res.status(404).json({ message: "Field not found." });
    if (!canManageField(authReq, field.ownerId)) return res.status(403).json({ message: "You cannot view slots for this field." });

    const slots = await prisma.slot.findMany({
      where: { fieldId, startTime: { gte: startOfDay, lte: endOfDay } },
      orderBy: { startTime: "asc" },
    });
    return res.json(slots);
  } catch (error) {
    console.error("Slot fetch error:", error);
    return res.status(400).json({ message: error instanceof Error ? error.message : "Error fetching slots." });
  }
};

export const generateSlotsForField = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const { fieldId, date: requestedDate } = req.body;
    if (!fieldId) return res.status(400).json({ message: "fieldId is required." });

    const field = await prisma.field.findUnique({
      where: { id: String(fieldId) },
      select: {
        id: true,
        ownerId: true,
        opening_time: true,
        closing_time: true,
        break_start: true,
        break_end: true,
        slotDurationMinutes: true,
      },
    });
    if (!field) return res.status(404).json({ message: "Field not found." });
    if (!canManageField(authReq, field.ownerId)) return res.status(403).json({ message: "You cannot generate slots for this field." });

    const dates: string[] = [];
    if (requestedDate) {
      const date = String(requestedDate);
      getDayBounds(date); // validate exact date format and calendar value
      dates.push(date);
    } else {
      const today = ethiopiaDateString(new Date());
      const [year, month, day] = today.split("-").map(Number);
      const utcMidnight = Date.UTC(year, month - 1, day);
      for (let offset = 0; offset < 15; offset++) {
        dates.push(new Date(utcMidnight + offset * 86_400_000).toISOString().slice(0, 10));
      }
    }

    let created = 0;
    for (const date of dates) {
      const result = await generateSlotsForFieldOnDate(field, date);
      created += result;
    }
    return res.json({ message: "Slots generated successfully.", count: created });
  } catch (error) {
    console.error("Slot generation error:", error);
    return res.status(400).json({ message: error instanceof Error ? error.message : "Error generating slots." });
  }
};
