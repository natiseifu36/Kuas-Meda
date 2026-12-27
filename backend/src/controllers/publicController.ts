// backend/src/controllers/publicController.ts
import { Request, Response } from "express";
import { getAvailableFields } from "../services/publicService";
import { expireStaleReservations } from "../services/booking.service";
import prisma from "../config/prisma";
import { generateSlotsForFieldOnDate } from "../services/slot.service";
import { getDayBounds } from "../utils/dateBounds";

export const availableFields = async (req: Request, res: Response) => {
  try {
    const date = String(req.query.date || "");
    const time = req.query.time ? String(req.query.time) : undefined;
    if (!date) return res.status(400).json({ message: "Date is required." });
    const fields = await getAvailableFields(date, time);
    return res.json(fields);
  } catch (error) {
    return res.status(400).json({
      message: error instanceof Error ? error.message : "Unable to load available fields.",
    });
  }
};

export const availableSlots = async (req: Request, res: Response) => {
  try {
    await expireStaleReservations();
    const fieldId = String(req.query.fieldId || "");
    const dateStr = String(req.query.date || "");
    if (!fieldId || !dateStr) {
      return res.status(400).json({ message: "fieldId and date are required." });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return res.status(400).json({ message: "Date must use YYYY-MM-DD format." });
    }

    const field = await prisma.field.findFirst({
      where: {
        id: fieldId,
        owner: { role: "Owner", approval: "approved", first_login: false },
      },
    });
    if (!field) return res.status(404).json({ message: "Field not found or not available." });

    const { startOfDay, endOfDay } = getDayBounds(dateStr);
    const now = new Date();
    let slots = await prisma.slot.findMany({
      where: {
        fieldId,
        startTime: { gte: startOfDay, lte: endOfDay },
      },
      include: {
        slotLocks: { where: { lockedUntil: { gt: now } }, select: { id: true } },
        bookings: { select: { needsOpponents: true, status: true } },
        bookingSlots: { select: { booking: { select: { needsOpponents: true, status: true } } } },
      },
      orderBy: { startTime: "asc" },
    });

    if (slots.length === 0) {
      await generateSlotsForFieldOnDate(field, dateStr);
      slots = await prisma.slot.findMany({
        where: { fieldId, startTime: { gte: startOfDay, lte: endOfDay } },
        include: {
          slotLocks: { where: { lockedUntil: { gt: now } }, select: { id: true } },
          bookings: { where: { status: { in: ["pending", "confirmed"] } }, select: { needsOpponents: true } },
          bookingSlots: { where: { booking: { status: { in: ["pending", "confirmed"] } } }, select: { booking: { select: { needsOpponents: true } } } },
        },
        orderBy: { startTime: "asc" },
      });
    }

    return res.json(slots.map((slot) => ({
      id: slot.id,
      startTime: slot.startTime,
      endTime: slot.endTime,
      userId: slot.userId,
      isBooked: Boolean(slot.userId) || slot.slotLocks.length > 0 || slot.bookings.some(b => ["pending", "confirmed"].includes(b.status)) || slot.bookingSlots.some(b => ["pending", "confirmed"].includes(b.booking.status)),
      isMissed: slot.bookings.some(b => b.status === "missed") || slot.bookingSlots.some(b => b.booking.status === "missed"),
      needsOpponents: slot.bookings.some(b => b.needsOpponents && b.status === "confirmed") || slot.bookingSlots.some(b => b.booking.needsOpponents && b.booking.status === "confirmed"),
    })));
  } catch (error) {
    console.error("Public availability error:", error);
    return res.status(500).json({ message: "Unable to load available slots." });
  }
};
