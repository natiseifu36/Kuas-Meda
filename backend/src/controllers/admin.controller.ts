// backend/src/controllers/admin.Controller.ts
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { IssueStatus } from "@prisma/client";
import dayjs from "dayjs";

export const getDashboard = async (req: Request, res: Response) => {
  try {
    const role = (req as any).user?.role;
    const ownerId = (req as any).user?.id;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const now = new Date();

    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());

    const fieldFilter = role === "Owner" ? { ownerId } : {};
    const slotOwnerFilter = role === "Owner" ? { field: { ownerId } } : {};

    const [
      totalOwners,
      approvedOwners,
      pendingOwners,
      rejectedOwners,

      totalFields,
      registeredToday,

      totalSlotsToday,
      bookedSlotsToday,
      missedSlotsToday,

      totalIssues,
      inProgressIssues,
      resolvedIssues,

      totalAgents,

      paymentsToday,
      totalIncome,
      weeklyIncome,
      profit,
    ] = await Promise.all([
      // OWNER INFO (admin only)
      prisma.user.count({ where: { role: "Owner" } }),

      prisma.user.count({
        where: { role: "Owner", approval: "approved" },
      }),

      prisma.user.count({
        where: { role: "Owner", approval: "pending" },
      }),

      prisma.user.count({
        where: { role: "Owner", approval: "rejected" },
      }),

      // FIELD INFO
      prisma.field.count({
        where: fieldFilter,
      }),

      prisma.field.count({
        where: {
          ...fieldFilter,
          createdAt: { gte: startOfToday },
        },
      }),

      // SLOT INFO
      prisma.slot.count({
        where: {
          ...slotOwnerFilter,
          startTime: {
            gte: startOfToday,
            lt: endOfToday,
          },
        },
      }),

      prisma.slot.count({
        where: {
          ...slotOwnerFilter,
          startTime: {
            gte: startOfToday,
            lt: endOfToday,
          },
          userId: { not: null },
        },
      }),

      prisma.slot.count({
        where: {
          ...slotOwnerFilter,
          startTime: {
            gte: startOfToday,
            lt: endOfToday,
          },
          endTime: {
            lte: now,
          },
          userId: null,
        },
      }),

      // ISSUES
      prisma.issue.count(),

      prisma.issue.count({
        where: { status: IssueStatus.IN_PROGRESS },
      }),

      prisma.issue.count({
        where: { status: IssueStatus.RESOLVED },
      }),

      // AGENTS
      prisma.user.count({
        where: { role: "Agent" },
      }),

      // ✅ TODAY
      prisma.payment.aggregate({
        _sum: { total: true },
        where: {
          status: "CONFIRMED",
          createdAt: { gte: startOfToday },
          ...(role === "Owner" && {
            booking: { field: { ownerId } },
          }),
        },
      }),

      // ✅ TOTAL
      prisma.payment.aggregate({
        _sum: { total: true },
        where: {
          status: "CONFIRMED",
          ...(role === "Owner" && {
            booking: { field: { ownerId } },
          }),
        },
      }),

      // ✅ WEEKLY
      prisma.payment.aggregate({
        _sum: { total: true },
        where: {
          status: "CONFIRMED",
          createdAt: { gte: startOfWeek, lt: endOfToday },
          ...(role === "Owner" && {
            booking: { field: { ownerId } },
          }),
        },
      }),

      // profit
      prisma.payment.aggregate({
        _sum: { total: true },
        where: {
          status: "CONFIRMED",
          serviceCharge: { gt: 0 },
          createdAt: { gte: startOfToday },
          ...(role === "Owner" && {
            booking: { field: { ownerId } },
          }),
        },
      }),
    ]);

    const unBookedSlotsToday =
      totalSlotsToday - bookedSlotsToday - missedSlotsToday;

    res.json({
      role,

      owners: {
        total: totalOwners,
        approved: approvedOwners,
        pending: pendingOwners,
        rejected: rejectedOwners,
      },

      fields: {
        totalFields,
        registeredToday,
      },

      bookings: {
        totalSlotsToday,
        bookedToday: bookedSlotsToday,
        unBookedToday: unBookedSlotsToday,
        missedToday: missedSlotsToday,
      },

      issues: {
        totalIssues,
        resolved: resolvedIssues,
        inProgress: inProgressIssues,
      },

      payments: {
        todayIncome: paymentsToday._sum.total || 0,
        totalIncome: totalIncome._sum.total || 0,
        weeklyIncome: weeklyIncome._sum.total || 0,
        profit: profit._sum.total || 0,
      },

      agents: {
        totalAgents,
        assignedToday: 0,
        topAgent: resolvedIssues,
      },
    });
  } catch (error) {
    console.error("Error in getDashboard:", error);
    res.status(500).json({ message: "Failed to fetch dashboard data" });
  }
};

export const getFieldsWithBookingStatus = async (
  req: Request,
  res: Response,
) => {
  try {
    const role = (req as any).user?.role;
    const ownerId = (req as any).user?.id;
    const dateStr = req.query.date as string;

    // Date range for selected day
    const selectedDate = dateStr ? new Date(dateStr) : new Date();
    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);
    const now = new Date();

    // 1️⃣ Fetch fields
    const fields = await prisma.field.findMany({
      where: role === "Owner" ? { ownerId } : {},
      include: { owner: true },
    });
    const fieldIds = fields.map((f) => f.id);

    // 2️⃣ Aggregate total and booked slots per field
    const slotCounts = await prisma.slot.groupBy({
      by: ["fieldId"],
      where: {
        fieldId: { in: fieldIds },
        startTime: { gte: startOfDay, lt: endOfDay },
      },
      _count: {
        _all: true, // total slots
        userId: true, // booked slots
      },
    });

    // 3️⃣ Aggregate missed slots per field
    const missedSlotsRaw = await prisma.slot.groupBy({
      by: ["fieldId"],
      where: {
        fieldId: { in: fieldIds },
        startTime: { gte: startOfDay, lt: endOfDay, lte: now },
        userId: null,
      },
      _count: { _all: true },
    });

    // 4️⃣ Map fields with counts
    const results = fields.map((field) => {
      const counts = slotCounts.find((s) => s.fieldId === field.id)?._count as
        | { _all: number; userId: number }
        | undefined;
      const missedCount = missedSlotsRaw.find((s) => s.fieldId === field.id)
        ?._count as { _all: number } | undefined;

      const totalSlots = counts?._all ?? 0;
      const bookedSlots = counts?.userId ?? 0;
      const missedSlots = missedCount?._all ?? 0;
      const unbookedSlots = totalSlots - bookedSlots - missedSlots;

      return {
        id: field.id,
        field_name: field.field_name,
        field_location: field.field_location,
        owner: { id: field.owner.id, name: field.owner.full_name },
        totalSlots,
        bookedSlots,
        missedSlots,
        unbookedSlots,
      };
    });

    res.json(results);
  } catch (error) {
    console.error("Error fetching fields with booking counts:", error);
    res.status(500).json({ message: "Failed to fetch fields" });
  }
};

export const getSlotsForField = async (req: Request, res: Response) => {
  try {
    const fieldId = req.params.fieldId as string;
    const date = req.query.date as string;

    if (!fieldId) {
      return res.status(400).json({ message: "Field ID is required" });
    }

    if (!date) {
      return res.status(400).json({ message: "Date is required" });
    }

    const selectedDate = new Date(date);

    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);

    const slots = await prisma.slot.findMany({
      where: {
        fieldId: fieldId,
        startTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      orderBy: {
        startTime: "asc",
      },
    });

    const now = new Date();

    const result = slots.map((slot) => ({
      id: slot.id,
      startTime: slot.startTime,
      endTime: slot.endTime,
      userId: slot.userId,
      isBooked: !!slot.userId,
      isMissed: slot.startTime < now && !slot.userId,
    }));

    res.json(result);
  } catch (error) {
    console.error("Error fetching slots:", error);
    res.status(500).json({ message: "Failed to fetch slots" });
  }
};
