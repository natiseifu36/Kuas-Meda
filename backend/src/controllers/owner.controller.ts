// backend/src/controllers/owner.controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { getDayBounds, ethiopiaDateString } from "../utils/dateBounds";
import { IssueStatus } from "@prisma/client";

export const getOwnerDashboard = async (req: Request & { user?: { id: string } }, res: Response) => {
  try {
    const ownerId = req.user?.id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const todayEthiopia = ethiopiaDateString(new Date());
    const { startOfDay, endOfDay } = getDayBounds(todayEthiopia);
    const todayUtc = new Date(`${todayEthiopia}T00:00:00.000Z`);
    todayUtc.setUTCDate(todayUtc.getUTCDate() - todayUtc.getUTCDay());
    const startOfWeek = getDayBounds(todayUtc.toISOString().slice(0, 10)).startOfDay;
    const now = new Date();

    const [
      totalFields, totalSlotsToday, bookedSlotsToday, missedSlotsToday,
      paymentsToday, weekIncome, totalIncome,
      totalIssues, inProgressIssues, resolvedIssues,
    ] = await Promise.all([
      prisma.field.count({ where: { ownerId } }),
      prisma.slot.count({ where: { field: { ownerId }, startTime: { gte: startOfDay, lt: endOfDay } } }),
      prisma.slot.count({ where: { field: { ownerId }, startTime: { gte: startOfDay, lt: endOfDay }, userId: { not: null } } }),
      prisma.slot.count({ where: { field: { ownerId }, startTime: { gte: startOfDay, lt: endOfDay }, endTime: { lte: now }, userId: null } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", createdAt: { gte: startOfDay, lt: endOfDay }, booking: { field: { ownerId } } } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", createdAt: { gte: startOfWeek, lt: endOfDay }, booking: { field: { ownerId } } } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", booking: { field: { ownerId } } } }),
      prisma.issue.count({ where: { field: { ownerId } } }),
      prisma.issue.count({ where: { field: { ownerId }, status: IssueStatus.IN_PROGRESS } }),
      prisma.issue.count({ where: { field: { ownerId }, status: IssueStatus.RESOLVED } }),
    ]);

    const unBookedSlotsToday = Math.max(0, totalSlotsToday - bookedSlotsToday - missedSlotsToday);
    return res.json({
      role: "Owner",
      fields: { totalFields, booked: bookedSlotsToday, notBooked: unBookedSlotsToday },
      bookings: {
        totalSlotsToday,
        bookedToday: bookedSlotsToday,
        unBookedToday: unBookedSlotsToday,
        missedToday: missedSlotsToday,
      },
      payments: {
        todayIncome: paymentsToday._sum.total || 0,
        weekIncome: weekIncome._sum.total || 0,
        totalIncome: totalIncome._sum.total || 0,
      },
      issues: { totalIssues, resolved: resolvedIssues, inProgress: inProgressIssues },
    });
  } catch (error) {
    console.error("Error loading owner dashboard:", error);
    return res.status(500).json({ message: "Failed to load owner dashboard" });
  }
};
