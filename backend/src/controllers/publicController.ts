// backend/src/controllers/publicController.ts
import { Request, Response } from "express";
import { getAvailableFields } from "../services/publicService";
import { expireStaleReservations } from "../services/booking.service";
import prisma from "../config/prisma";
import { generateSlotsForFieldOnDate } from "../services/slot.service";
import { getDayBounds } from "../utils/dateBounds";
import { getPublicSlotState } from "../services/opponent-booking.rules";
import { createFieldSlug, normalizeFieldSlug } from "../utils/fieldSlug";

export const availableFields = async (req: Request, res: Response) => {
  try {
    const date = String(req.query.date || "");
    const time = req.query.time ? String(req.query.time) : undefined;
    const fieldId = req.query.fieldId ? String(req.query.fieldId) : undefined;
    if (!date) return res.status(400).json({ message: "Date is required." });
    const fields = await getAvailableFields(date, time, fieldId);
    return res.json(fields);
  } catch (error) {
    return res.status(400).json({
      message: error instanceof Error ? error.message : "Unable to load available fields.",
    });
  }
};

export const fieldBySlug = async (req: Request, res: Response) => {
  try {
    const slug = String(req.query.slug || "").trim().toLowerCase();
    const date = String(req.query.date || "");
    if (!slug || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "A valid field slug and date are required." });
    }
    const slugFields = await prisma.field.findMany({
      where: { onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved" } },
      select: { id: true, field_name: true },
    });
    const fields = await prisma.field.findMany({
      where: { onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved", first_login: false } },
      select: { id: true, field_name: true },
    });
    const counts = new Map<string, number>();
    slugFields.forEach((field) => {
      const base = normalizeFieldSlug(field.field_name);
      counts.set(base, (counts.get(base) ?? 0) + 1);
    });
    const match = fields.find((field) =>
      createFieldSlug(field.field_name, field.id, (counts.get(normalizeFieldSlug(field.field_name)) ?? 0) > 1) === slug
    );
    if (!match) return res.status(404).json({ message: "This field link is invalid or the field is no longer available." });
    const results = await getAvailableFields(date, undefined, match.id);
    const field = results[0];
    if (!field) return res.status(404).json({ message: "This field is not currently available for online booking." });
    return res.json({ ...field, fieldSlug: slug });
  } catch (error) {
    console.error("Public field slug lookup failed:", error);
    return res.status(500).json({ message: "Unable to load this field." });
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
        onboardingStatus: "APPROVED",
        owner: { role: "Owner", approval: "approved", first_login: false },
      },
    });
    if (!field) return res.status(404).json({ message: "Field not found or not available." });

    const { startOfDay, endOfDay } = getDayBounds(dateStr);
    const now = new Date();
    let slots = await prisma.slot.findMany({
      where: {
        fieldId,
        startTime: { gte: new Date(Math.max(startOfDay.getTime(), now.getTime() + 60 * 60 * 1000)), lte: endOfDay },
      },
      include: {
        slotLocks: { where: { lockedUntil: { gt: now } }, select: { id: true } },
        bookings: { select: { id: true, needsOpponents: true, status: true, slotId: true } },
        bookingSlots: { select: { booking: { select: { id: true, needsOpponents: true, status: true, slotId: true } } } },
      },
      orderBy: { startTime: "asc" },
    });

    if (slots.length === 0) {
      await generateSlotsForFieldOnDate(field, dateStr);
      slots = await prisma.slot.findMany({
        where: { fieldId, startTime: { gte: new Date(Math.max(startOfDay.getTime(), now.getTime() + 60 * 60 * 1000)), lte: endOfDay } },
        include: {
          slotLocks: { where: { lockedUntil: { gt: now } }, select: { id: true } },
          bookings: { select: { id: true, needsOpponents: true, status: true, slotId: true } },
          bookingSlots: { select: { booking: { select: { id: true, needsOpponents: true, status: true, slotId: true } } } },
        },
        orderBy: { startTime: "asc" },
      });
    }

    return res.json(slots.map(slot => {
      const linkedBookings = [...slot.bookings, ...slot.bookingSlots.map(link => link.booking)]
        .filter((booking, index, all) => all.findIndex(item => item.id === booking.id) === index);
      const activeBookings = linkedBookings.filter(b => ["pending", "confirmed"].includes(b.status));
      const publicState = getPublicSlotState(activeBookings, slot.slotLocks.length > 0, Boolean(slot.userId));
      return {
        id: slot.id, startTime: slot.startTime, endTime: slot.endTime, userId: slot.userId,
        ...publicState,
        isMissed: linkedBookings.some(b => b.status === "missed"),
        needsOpponents: publicState.isOpponentJoinable,
      };
    }));
  } catch (error) {
    console.error("Public availability error:", error);
    return res.status(500).json({ message: "Unable to load available slots." });
  }
};
