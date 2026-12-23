// backend/src/controllers/owner.controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { getDayBounds, ethiopiaDateString } from "../utils/dateBounds";

export const getOwnerDashboard = async (
  req: Request & { user?: { id: string } },
  res: Response,
) => {
  try {
    const ownerId = req.user?.id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    // Start and end of today
    const todayEthiopia = ethiopiaDateString(new Date());
    const { startOfDay: startOfToday, endOfDay: endOfToday } = getDayBounds(todayEthiopia);

    // Start of week (Sunday) in Ethiopia time
    const todayUtc = new Date(`${todayEthiopia}T00:00:00.000Z`);
    todayUtc.setUTCDate(todayUtc.getUTCDate() - todayUtc.getUTCDay());
    const startOfWeek = getDayBounds(todayUtc.toISOString().slice(0, 10)).startOfDay;

    // 1️⃣ Fields for this owner
    const totalFields = await prisma.field.count({ where: { ownerId } });

    // 2️⃣ Bookings for this owner's fields
    const totalBookings = await prisma.booking.count({
      where: { field: { ownerId } },
    });

    // Bookings today
    const bookingsToday = await prisma.booking.count({
      where: {
        field: { ownerId },
        createdAt: { gte: startOfToday, lt: endOfToday },
      },
    });

    const now = new Date();

    // Slots for today (booked / missed / unbooked)
    const totalSlotsToday = await prisma.slot.count({
      where: {
        field: { ownerId },
        startTime: { gte: startOfToday, lt: endOfToday },
      },
    });

    const bookedSlotsToday = await prisma.slot.count({
      where: {
        field: { ownerId },
        startTime: { gte: startOfToday, lt: endOfToday },
        userId: { not: null },
      },
    });

    const missedSlotsToday = await prisma.slot.count({
      where: {
        field: { ownerId },
        startTime: { gte: startOfToday, lt: endOfToday },
        endTime: { lte: now },
        userId: null,
      },
    });

    const unBookedSlotsToday =
      totalSlotsToday - bookedSlotsToday - missedSlotsToday;

    // 3️⃣ Payments
    const paymentsToday = await prisma.payment.aggregate({
      _sum: { total: true },
      where: {
        status: "CONFIRMED",
        createdAt: { gte: startOfToday, lt: endOfToday },
        booking: { field: { ownerId } },
      },
    });

    const weekIncomeResult = await prisma.payment.aggregate({
      _sum: { total: true },
      where: {
        status: "CONFIRMED",
        booking: { field: { ownerId } },
        createdAt: { gte: startOfWeek, lt: endOfToday },
      },
    });

    const totalIncome = await prisma.payment.aggregate({
      _sum: { total: true },
      where: { status: "CONFIRMED", booking: { field: { ownerId } } },
    });

    // 4️⃣ Send structured response
    res.json({
      role: "Owner",
      fields: {
        totalFields,
        booked: bookedSlotsToday,
        notBooked: unBookedSlotsToday,
        bookingsToday: bookedSlotsToday,
      },
      bookings: {
        totalSlotsToday,
        bookedToday: bookedSlotsToday,
        unBookedToday: unBookedSlotsToday,
        missedToday: missedSlotsToday,
      },
      payments: {
        todayIncome: paymentsToday._sum.total || 0,
        weekIncome: weekIncomeResult._sum.total || 0,
        totalIncome: totalIncome._sum.total || 0,
      },
    });
  } catch (error) {
    console.error("Error loading owner dashboard:", error);
    res.status(500).json({ message: "Failed to load owner dashboard" });
  }
};
