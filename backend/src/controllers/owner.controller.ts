// backend/src/controllers/owner.controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { getDayBounds, ethiopiaDateString } from "../utils/dateBounds";
import { IssueStatus } from "@prisma/client";
import { createFieldSlug, normalizeFieldSlug } from "../utils/fieldSlug";

export const getOwnerDashboard = async (req: Request & { user?: { id: string } }, res: Response) => {
  try {
    const ownerId = req.user?.id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const slug = String(req.params.fieldSlug || "").trim().toLowerCase();
    if (!slug) return res.status(400).json({ message: "Field website slug is required." });
    const publicFields = await prisma.field.findMany({
      where: { onboardingStatus: "APPROVED", owner: { role: "Owner", approval: "approved" } },
      select: { id: true, ownerId: true, field_name: true },
    });
    const slugCounts = new Map<string, number>();
    publicFields.forEach((f) => {
      const base = normalizeFieldSlug(f.field_name);
      slugCounts.set(base, (slugCounts.get(base) ?? 0) + 1);
    });
    const field = publicFields.find((f) =>
      createFieldSlug(f.field_name, f.id, (slugCounts.get(normalizeFieldSlug(f.field_name)) ?? 0) > 1) === slug
    );
    if (!field) return res.status(404).json({ message: "Field website not found." });
    if (field.ownerId !== ownerId) return res.status(403).json({ message: "You do not own this field website." });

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
      prisma.field.count({ where: { id: field.id } }),
      prisma.slot.count({ where: { fieldId: field.id, startTime: { gte: startOfDay, lt: endOfDay } } }),
      prisma.slot.count({ where: { fieldId: field.id, startTime: { gte: startOfDay, lt: endOfDay }, userId: { not: null } } }),
      prisma.slot.count({ where: { fieldId: field.id, startTime: { gte: startOfDay, lt: endOfDay }, endTime: { lte: now }, userId: null } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", createdAt: { gte: startOfDay, lt: endOfDay }, booking: { fieldId: field.id } } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", createdAt: { gte: startOfWeek, lt: endOfDay }, booking: { fieldId: field.id } } }),
      prisma.payment.aggregate({ _sum: { total: true }, where: { status: "CONFIRMED", booking: { fieldId: field.id } } }),
      prisma.issue.count({ where: { fieldId: field.id, OR: [{ category: null }, { OR: [{ category: null }, { category: { not: "technical" } }] }] } }),
      prisma.issue.count({ where: { fieldId: field.id, OR: [{ category: null }, { category: { not: "technical" } }], status: IssueStatus.IN_PROGRESS } }),
      prisma.issue.count({ where: { fieldId: field.id, OR: [{ category: null }, { category: { not: "technical" } }], status: IssueStatus.RESOLVED } }),
    ]);

    const unBookedSlotsToday = Math.max(0, totalSlotsToday - bookedSlotsToday - missedSlotsToday);
    return res.json({
      role: "Owner",
      field: { id: field.id, name: field.field_name, fieldSlug: slug },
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
